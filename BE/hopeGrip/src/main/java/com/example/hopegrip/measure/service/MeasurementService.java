package com.example.hopegrip.measure.service;

import com.example.hopegrip.Patient.entity.Patient;
import com.example.hopegrip.measure.dto.DailyAgg;
import com.example.hopegrip.measure.dto.InstantMeasureReq;
import com.example.hopegrip.measure.dto.MeasurementDailyResDto;
import com.example.hopegrip.measure.dto.MeasurementInstantResDto;
import com.example.hopegrip.measure.entity.*;
import com.example.hopegrip.measure.repo.*;
import jakarta.persistence.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MeasurementService {

    private final EntityManager em;
    private final MeasurementInstantRepository instantRepo;
    private final MeasurementDailyRepository dailyRepo;

    @Transactional
    public Long saveInstantAndRefreshDaily(InstantMeasureReq req) {
        Patient patient = em.find(Patient.class, req.patientId());
        if (patient == null) throw new EntityNotFoundException("Patient not found: " + req.patientId());

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Seoul"));

        // 1) INSTANT 저장
        MeasurementInstant inst = new MeasurementInstant();
        inst.setPatient(patient);
        inst.setMeasurementDate(today);
        inst.setMin_w(req.min_w());
        inst.setMax_w(req.max_w());
        inst.setAvg_w(req.avg_w());
        instantRepo.save(inst);

        // 2) JPQL로 그날 INSTANT 집계
        DailyAgg a = instantRepo.aggregateForDay(patient.getPatientId(), today);
        double minW = a.min_w() == null ? 0.0 : a.min_w();
        double maxW = a.max_w() == null ? 0.0 : a.max_w();
        double avgW = a.avg_w() == null ? 0.0 : a.avg_w();
        int count   = a.cnt() == null ? 0 : a.cnt().intValue();

        // 3) DAILY upsert (유니크 + 락으로 안전)
        MeasurementDaily daily = dailyRepo.findForUpdate(patient.getPatientId(), today)
                .orElseGet(() -> {
                    MeasurementDaily d = new MeasurementDaily();
                    d.setPatient(patient);
                    d.setMeasurementDate(today);
                    return d;
                });

        daily.setMin_w(minW);
        daily.setMax_w(maxW);
        daily.setAvg_w(avgW);
        daily.setMeasureCount(count);

        dailyRepo.save(daily);
        return inst.getMi_id();
    }

    @Transactional(readOnly = true)
    public List<MeasurementInstantResDto> findAllInstants() {
        List<MeasurementInstant> rows = instantRepo.findAllOrdered(); // 환자↑ 날짜↑ mi_id↑

        // 환자 -> (날짜 -> 현재 진행번호)
        Map<Long, Map<LocalDate, Integer>> seq = new HashMap<>();

        List<MeasurementInstantResDto> out = new ArrayList<>(rows.size());
        for (var i : rows) {
            Long pid = i.getPatient().getPatientId();
            LocalDate date = i.getMeasurementDate();

            Map<LocalDate, Integer> perDate = seq.computeIfAbsent(pid, k -> new HashMap<>());
            int next = perDate.getOrDefault(date, 0) + 1;
            perDate.put(date, next);                    // 누적 (자정 기준으로 자동 리셋)

            out.add(new MeasurementInstantResDto(
                    pid,
                    date,
                    next,                                // <- 진행 번호(1,2,3…)
                    i.getMin_w(),
                    i.getMax_w(),
                    i.getAvg_w()
            ));
        }
        return out;
    }

    // --------------------
    // INSTANT 전체 (특정 환자) - 동일 로직
    // --------------------
    @Transactional(readOnly = true)
    public List<MeasurementInstantResDto> findAllInstantsByPatient(Long patientId) {
        List<MeasurementInstant> rows = instantRepo.findByPatientOrdered(patientId); // 날짜↑ mi_id↑

        Map<LocalDate, Integer> perDate = new HashMap<>();
        List<MeasurementInstantResDto> out = new ArrayList<>(rows.size());

        for (var i : rows) {
            LocalDate date = i.getMeasurementDate();
            int next = perDate.getOrDefault(date, 0) + 1;  // 자정 넘어가면 새 key로 1부터
            perDate.put(date, next);

            out.add(new MeasurementInstantResDto(
                    i.getPatient().getPatientId(),
                    date,
                    next,                                   // <- 진행 번호
                    i.getMin_w(),
                    i.getMax_w(),
                    i.getAvg_w()
            ));
        }
        return out;
    }

    // --------------------
    // DAILY (그대로 유지)
    // --------------------
    @Transactional(readOnly = true)
    public List<MeasurementDailyResDto> findAllDailies() {
        return dailyRepo.findAllOrdered()
                .stream()
                .map(d -> new MeasurementDailyResDto(
                        d.getPatient().getPatientId(),
                        d.getMeasurementDate(),
                        d.getMeasureCount(),
                        d.getMin_w(),
                        d.getMax_w(),
                        d.getAvg_w()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MeasurementDailyResDto> findAllDailiesByPatient(Long patientId) {
        return dailyRepo.findByPatientOrdered(patientId)
                .stream()
                .map(d -> new MeasurementDailyResDto(
                        d.getPatient().getPatientId(),
                        d.getMeasurementDate(),
                        d.getMeasureCount(),
                        d.getMin_w(),
                        d.getMax_w(),
                        d.getAvg_w()
                ))
                .toList();
    }

    // 유틸
    private static String key(Long pid, LocalDate date) {
        return pid + "|" + date;
    }

    private static Integer nvl(Integer v) {
        return v == null ? 0 : v;
    }
}

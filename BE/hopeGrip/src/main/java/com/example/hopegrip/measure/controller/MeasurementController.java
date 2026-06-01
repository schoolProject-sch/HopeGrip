package com.example.hopegrip.measure.controller;

import com.example.hopegrip.measure.dto.InstantMeasureReq;
import com.example.hopegrip.measure.dto.MeasurementDailyResDto;
import com.example.hopegrip.measure.dto.MeasurementInstantResDto;
import com.example.hopegrip.measure.service.MeasurementService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/measurement")
public class MeasurementController {

    private final MeasurementService measurementService;

    @PostMapping("/save")
    public Long saveMeasurement(@RequestBody InstantMeasureReq instantMeasureReq){

        return measurementService.saveInstantAndRefreshDaily(instantMeasureReq);
    }

    @GetMapping("/instant/all")
    public List<MeasurementInstantResDto> getAllInstant(
            @RequestParam(required = false) Long patientId
    ) {
        return (patientId == null)
                ? measurementService.findAllInstants()
                : measurementService.findAllInstantsByPatient(patientId);
    }

    /** DAILY 전체 조회
     *  - ?patientId=1 이면 해당 환자만
     *  - 파라미터 없으면 모든 환자 전체
     */
    @GetMapping("/daily/all")
    public List<MeasurementDailyResDto> getAllDaily(
            @RequestParam(required = false) Long patientId
    ) {
        return (patientId == null)
                ? measurementService.findAllDailies()
                : measurementService.findAllDailiesByPatient(patientId);
    }
}

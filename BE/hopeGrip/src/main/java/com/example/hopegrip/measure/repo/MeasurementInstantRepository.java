package com.example.hopegrip.measure.repo;

import com.example.hopegrip.measure.dto.DailyAgg;
import com.example.hopegrip.measure.entity.MeasurementInstant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface MeasurementInstantRepository extends JpaRepository<MeasurementInstant, Long> {

    @Query("""
  select new com.example.hopegrip.measure.dto.DailyAgg(
    min(m.min_w), max(m.max_w), avg(m.avg_w), count(m.mi_id)
  )
  from MeasurementInstant m
  where m.patient.patientId = :pid and m.measurementDate = :date
""")
    DailyAgg aggregateForDay(@Param("pid") Long patientId,
                             @Param("date") java.time.LocalDate date);

    @Query("""
        select m
        from MeasurementInstant m
        where m.patient.patientId = :pid
        order by m.measurementDate asc, m.mi_id asc
    """)
    List<MeasurementInstant> findByPatientOrdered(@Param("pid") Long patientId);

    // 전체: 환자↑, 날짜↑, mi_id↑
    @Query("""
        select m
        from MeasurementInstant m
        order by m.patient.patientId asc, m.measurementDate asc, m.mi_id asc
    """)
    List<MeasurementInstant> findAllOrdered();
}

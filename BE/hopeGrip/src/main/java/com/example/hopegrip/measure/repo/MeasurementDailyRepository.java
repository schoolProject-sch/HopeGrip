package com.example.hopegrip.measure.repo;

import com.example.hopegrip.measure.entity.MeasurementDaily;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MeasurementDailyRepository extends JpaRepository<MeasurementDaily, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
      select d from MeasurementDaily d
      where d.patient.patientId = :pid and d.measurementDate = :date
    """)
    Optional<MeasurementDaily> findForUpdate(@Param("pid") Long patientId, @Param("date") LocalDate date);

    // 환자별: 날짜↑
    @Query("""
        select d
        from MeasurementDaily d
        where d.patient.patientId = :pid
        order by d.measurementDate asc
    """)
    List<MeasurementDaily> findByPatientOrdered(@Param("pid") Long patientId);

    // 전체: 환자↑, 날짜↑
    @Query("""
        select d
        from MeasurementDaily d
        order by d.patient.patientId asc, d.measurementDate asc
    """)
    List<MeasurementDaily> findAllOrdered();
}
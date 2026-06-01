package com.example.hopegrip.Patient.repository;

import com.example.hopegrip.Patient.entity.Patient;
import com.example.hopegrip.doctor.dto.ShowPatientDto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    Boolean existsBySettingId(String settingId);

    Optional<Patient> findBySettingId(String settingId);

    @Query("""
       select new com.example.hopegrip.doctor.dto.ShowPatientDto(
           p.patientId, p.patientName, p.gender, p.birth
       )
       from Patient p
       order by p.patientId
       """)
    List<ShowPatientDto> findAllForShow();
}

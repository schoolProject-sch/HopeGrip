package com.example.hopegrip.doctor.repo;

import com.example.hopegrip.doctor.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor,Long> {

    Boolean existsByDoctorSettingId(String doctorSettingId);

    Optional<Doctor> findByDoctorSettingId(String doctorSettingId);
}

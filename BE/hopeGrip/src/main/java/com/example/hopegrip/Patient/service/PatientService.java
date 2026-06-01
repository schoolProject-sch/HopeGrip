package com.example.hopegrip.Patient.service;

import com.example.hopegrip.Patient.repository.PatientRepository;
import com.example.hopegrip.doctor.dto.ShowPatientDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PatientService {

    private final PatientRepository patientRepository;

    public java.util.List<ShowPatientDto> getAllPatients() {
        return patientRepository.findAllForShow();
    }
}

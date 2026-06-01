package com.example.hopegrip.Patient.controller;

import com.example.hopegrip.Patient.service.PatientService;
import com.example.hopegrip.doctor.dto.ShowPatientDto;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PatientController {

    private final PatientService patientService;

    @GetMapping("/show-patient")
    public java.util.List<ShowPatientDto> findAllPatients() {
        return patientService.getAllPatients();
    }
}

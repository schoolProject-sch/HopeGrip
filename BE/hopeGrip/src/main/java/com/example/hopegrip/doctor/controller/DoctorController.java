package com.example.hopegrip.doctor.controller;

import com.example.hopegrip.doctor.dto.DoctorDto;
import com.example.hopegrip.doctor.service.DoctorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DoctorController {

    private DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {

        this.doctorService = doctorService;
    }

    @PostMapping("/doctorJoin")
    public ResponseEntity<String> doctorJoinProcess(@ModelAttribute DoctorDto doctorDto) {

        return ResponseEntity.ok(doctorService.doctorJoin(doctorDto));
    }
}

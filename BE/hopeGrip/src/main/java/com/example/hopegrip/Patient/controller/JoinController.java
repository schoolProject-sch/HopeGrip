package com.example.hopegrip.Patient.controller;

import com.example.hopegrip.Patient.dto.JoinDto;
import com.example.hopegrip.Patient.service.JoinService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class JoinController {

    private final JoinService joinService;

    public JoinController(JoinService joinService) {

        this.joinService = joinService;
    }

    @PostMapping("/join")
    public ResponseEntity<String> joinProcess(@ModelAttribute JoinDto joinDto) {

        return ResponseEntity.ok(joinService.joinProcess(joinDto));
    }
}

package com.example.hopegrip.doctor.dto;

public record ShowPatientDto(

        Long patientId,
        String patientName,
        String gender,
        Integer birth
) {
}

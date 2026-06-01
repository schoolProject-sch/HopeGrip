package com.example.hopegrip.measure.dto;

import java.time.LocalDate;

public record MeasurementInstantResDto(

        Long patientId,
        LocalDate measurementDate,
        Integer measureCount,
        Double min_w,
        Double max_w,
        Double avg_w
) {}

package com.example.hopegrip.measure.dto;

import java.time.LocalDate;

public record MeasurementDailyResDto(

        Long patientId,
        LocalDate measureDate,
        Integer measureCount,
        Double min_w,
        Double max_w,
        Double avg_w
) {
}

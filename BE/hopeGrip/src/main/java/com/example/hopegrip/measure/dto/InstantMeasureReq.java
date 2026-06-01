package com.example.hopegrip.measure.dto;

public record InstantMeasureReq(
        Long patientId,
        Double min_w,
        Double max_w,
        Double avg_w
) {
}

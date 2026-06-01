package com.example.hopegrip.measure.entity;

import com.example.hopegrip.Patient.entity.Patient;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@Table(
        name = "measurement_instant",
        indexes = {
                @Index(name="idx_instant_patient_date", columnList="measurement_date, patientId")
        }
)
public class MeasurementInstant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mi_id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="patientId", nullable=false, referencedColumnName = "patientId")
    private Patient patient;

    @Column(name = "measurement_date", nullable = false)
    private LocalDate measurementDate;

    private Double min_w;
    private Double max_w;
    private Double avg_w;
}

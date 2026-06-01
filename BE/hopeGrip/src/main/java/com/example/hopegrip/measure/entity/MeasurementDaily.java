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
        name = "measurement_daily",
        uniqueConstraints = @UniqueConstraint(               // 환자×날짜 1건 보장
                name = "uq_daily_patient_date",
                columnNames = {"patientId", "measurement_date"}
        ),
        indexes = {
                @Index(name="idx_daily_patient_date", columnList="measurement_date, patientId")
        }
)
public class MeasurementDaily {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long md_id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="patientId", nullable=false, referencedColumnName = "patientId")
    private Patient patient;

    @Column(name="measurement_date", nullable=false)
    private LocalDate measurementDate;

    private Double min_w;
    private Double max_w;
    private Double avg_w;
    private Integer measureCount;
}

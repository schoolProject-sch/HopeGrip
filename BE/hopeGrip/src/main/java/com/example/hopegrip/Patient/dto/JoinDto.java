package com.example.hopegrip.Patient.dto;

import lombok.Data;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Data
public class JoinDto {
    private String patientName;
    private String gender;
    private Integer birth;
    private String phoneNumber;
    private String settingId;
    private String password;
}

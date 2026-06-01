package com.example.hopegrip.doctor.dto;

import lombok.Data;
import lombok.Getter;
import lombok.Setter;

@Data
@Getter
@Setter
public class DoctorDto {

    private String doctorName;
    private String doctorSettingId;
    private String doctorPassword;
}

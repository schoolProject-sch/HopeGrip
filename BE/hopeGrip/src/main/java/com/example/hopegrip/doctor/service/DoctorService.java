package com.example.hopegrip.doctor.service;

import com.example.hopegrip.Patient.dto.JoinDto;
import com.example.hopegrip.doctor.dto.DoctorDto;
import com.example.hopegrip.doctor.entity.Doctor;
import com.example.hopegrip.doctor.repo.DoctorRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final BCryptPasswordEncoder bCryptPasswordEncoder;

    public DoctorService(DoctorRepository doctorRepository, BCryptPasswordEncoder bCryptPasswordEncoder) {

        this.doctorRepository = doctorRepository;
        this.bCryptPasswordEncoder = bCryptPasswordEncoder;
    }

    public String doctorJoin(DoctorDto doctorDto) {

        String doctorName = doctorDto.getDoctorName();
        String doctorSettingId = doctorDto.getDoctorSettingId();
        String doctorPassword = doctorDto.getDoctorPassword();

        Boolean isExist = doctorRepository.existsByDoctorSettingId(doctorSettingId);

        if(isExist) {

            return "그런 사람 없음";
        }

        Doctor doctorData = new Doctor();

        doctorData.setDoctorName(doctorName);
        doctorData.setDoctorSettingId(doctorSettingId);
        doctorData.setDoctorPassword(bCryptPasswordEncoder.encode(doctorPassword));

        doctorRepository.save(doctorData);

        return "의사 회원가입 완료";
    }
}

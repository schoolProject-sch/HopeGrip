package com.example.hopegrip.Patient.service;

import com.example.hopegrip.Patient.dto.JoinDto;
import com.example.hopegrip.Patient.entity.Patient;
import com.example.hopegrip.Patient.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class JoinService {

    private final PatientRepository patientRepository;
    private final BCryptPasswordEncoder bCryptPasswordEncoder;

    public JoinService(PatientRepository patientRepository, BCryptPasswordEncoder bCryptPasswordEncoder) {

        this.patientRepository = patientRepository;
        this.bCryptPasswordEncoder = bCryptPasswordEncoder;
    }

    public String joinProcess(JoinDto joinDto) {

        String name = joinDto.getPatientName();
        String gender = joinDto.getGender();
        Integer birth = joinDto.getBirth();
        String phoneNumber = joinDto.getPhoneNumber();
        String settingId = joinDto.getSettingId();
        String password = joinDto.getPassword();

        Boolean isExist = patientRepository.existsBySettingId(settingId);

        if(isExist) {

            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 존재하는 아이디입니다.");
        }

        Patient patientData = new Patient();

        patientData.setPatientName(name);
        patientData.setGender(gender);
        patientData.setBirth(birth);
        patientData.setPhoneNumber(phoneNumber);
        patientData.setSettingId(settingId);
        patientData.setPassword(bCryptPasswordEncoder.encode(password));

        patientRepository.save(patientData);

        return "회원가입 완료";
    }
}

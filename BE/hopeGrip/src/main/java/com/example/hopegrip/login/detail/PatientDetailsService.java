package com.example.hopegrip.login.detail;

import com.example.hopegrip.Patient.entity.Patient;
import com.example.hopegrip.Patient.repository.PatientRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class PatientDetailsService implements UserDetailsService {

    private final PatientRepository patientRepository;

    public PatientDetailsService(PatientRepository patientRepository) {

        this.patientRepository = patientRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {

        return patientRepository.findBySettingId(username)
                .map(PatientDetails::new)
                .orElseThrow(() -> new UsernameNotFoundException("아이디가 맞지 않음"));
    }
}

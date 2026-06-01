package com.example.hopegrip.login.detail;

import com.example.hopegrip.doctor.repo.DoctorRepository;
import com.example.hopegrip.doctor.entity.Doctor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class DoctorDetailsService implements UserDetailsService {

    private final DoctorRepository doctorRepository;

    public DoctorDetailsService(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {

        return doctorRepository.findByDoctorSettingId(username)
                .map(DoctorDetails::new)
                .orElseThrow(() -> new UsernameNotFoundException("아이디가 맞지 않음"));
    }
}

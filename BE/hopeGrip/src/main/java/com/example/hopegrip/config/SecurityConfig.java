package com.example.hopegrip.config;

import com.example.hopegrip.login.detail.DoctorDetailsService;
import com.example.hopegrip.login.detail.PatientDetailsService;
import com.example.hopegrip.login.filter.LoginFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public BCryptPasswordEncoder bCryptPasswordEncoder() {

        return new BCryptPasswordEncoder();
    }

    // ✅ 환자용 Provider
    @Bean
    public DaoAuthenticationProvider patientAuthProvider(
            PatientDetailsService patientDetailsService,
            BCryptPasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider p = new DaoAuthenticationProvider();
        p.setUserDetailsService(patientDetailsService);
        p.setPasswordEncoder(passwordEncoder);
        return p;
    }

    // ✅ 의사용 Provider
    @Bean
    public DaoAuthenticationProvider doctorAuthProvider(
            DoctorDetailsService doctorDetailsService,
            BCryptPasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider p = new DaoAuthenticationProvider();
        p.setUserDetailsService(doctorDetailsService);
        p.setPasswordEncoder(passwordEncoder);
        return p;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, DaoAuthenticationProvider patientAuthProvider, DaoAuthenticationProvider doctorAuthProvider) throws Exception {

        http.csrf(csrf -> csrf.disable());
        http.formLogin(auth -> auth.disable());
        http.httpBasic(auth -> auth.disable());
        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/**","/login/patient", "/login/doctor", "/doctorJoin", "/join").permitAll()
                .anyRequest().authenticated());

        var patientAuthManager = new ProviderManager(patientAuthProvider);
        var doctorAuthManager = new ProviderManager(doctorAuthProvider);

        var patientLoginFilter = new LoginFilter(patientAuthManager);
        patientLoginFilter.setFilterProcessesUrl("/login/patient"); // URL 매핑
        patientLoginFilter.setUsernameParameter("settingId");

        LoginFilter doctorLoginFilter = new LoginFilter(doctorAuthManager);
        doctorLoginFilter.setFilterProcessesUrl("/login/doctor");
        doctorLoginFilter.setUsernameParameter("doctorSettingId");

        http.addFilterAt(patientLoginFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterAt(doctorLoginFilter, UsernamePasswordAuthenticationFilter.class);

        http
                .sessionManagement((session) -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS));

        return http.build();
    }
}

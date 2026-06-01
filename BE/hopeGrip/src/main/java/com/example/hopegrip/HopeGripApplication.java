package com.example.hopegrip;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HopeGripApplication {

    public static void main(String[] args) {
        SpringApplication.run(HopeGripApplication.class, args);
    }

}

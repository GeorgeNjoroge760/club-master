package com.clubmaster;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ClubMasterApplication {

    public static void main(String[] args) {
        SpringApplication.run(ClubMasterApplication.class, args);
    }
}

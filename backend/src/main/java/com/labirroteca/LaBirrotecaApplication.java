package com.labirroteca;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class LaBirrotecaApplication {

    public static void main(String[] args) {
        SpringApplication.run(LaBirrotecaApplication.class, args);
    }
}

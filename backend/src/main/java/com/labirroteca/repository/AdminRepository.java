package com.labirroteca.repository;

import com.labirroteca.entity.Admin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminRepository extends JpaRepository<Admin, Long> {

    Optional<Admin> findByEmailIgnoreCaseAndActivoTrue(String email);

    Optional<Admin> findByEmailIgnoreCase(String email);
}

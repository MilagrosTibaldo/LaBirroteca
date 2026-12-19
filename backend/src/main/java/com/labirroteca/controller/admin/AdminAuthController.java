package com.labirroteca.controller.admin;

import com.labirroteca.config.JwtService;
import com.labirroteca.dto.LoginRequest;
import com.labirroteca.dto.LoginResponse;
import com.labirroteca.entity.Admin;
import com.labirroteca.exception.ResourceNotFoundException;
import com.labirroteca.repository.AdminRepository;
import jakarta.validation.Valid;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private final AuthenticationManager authManager;
    private final AdminRepository adminRepo;
    private final JwtService jwt;

    public AdminAuthController(
            AuthenticationManager authManager,
            AdminRepository adminRepo,
            JwtService jwt
    ) {
        this.authManager = authManager;
        this.adminRepo = adminRepo;
        this.jwt = jwt;
    }

    @PostMapping("/login")
    public LoginResponse autenticar(@Valid @RequestBody LoginRequest credenciales) {
        String emailNormalizado = credenciales.email().trim();
        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(emailNormalizado, credenciales.password())
        );

        Admin admin = adminRepo.findByEmailIgnoreCaseAndActivoTrue(emailNormalizado)
                .orElseThrow(() -> new ResourceNotFoundException("Administrador no encontrado."));

        String jwtToken = jwt.generateToken(admin.getEmail(), admin.getNombre());
        return new LoginResponse(jwtToken, admin.getNombre(), admin.getEmail());
    }

    @GetMapping("/me")
    public Map<String, String> obtenerPerfilActual(Authentication auth) {
        Admin admin = adminRepo.findByEmailIgnoreCaseAndActivoTrue(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Administrador no encontrado."));

        return Map.of(
                "nombre", admin.getNombre(),
                "email", admin.getEmail()
        );
    }
}

package com.labirroteca.dto;

public record LoginResponse(
        String token,
        String nombre,
        String email
) {
}

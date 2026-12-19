package com.labirroteca.dto;

public record CategoriaResponse(
        Long id,
        String nombre,
        String slug,
        Boolean activa
) {
}

package com.labirroteca.dto;

import java.util.List;

public record ProductoResponse(
        Long id,
        Long categoriaId,
        String categoriaNombre,
        String categoriaSlug,
        String nombre,
        String marca,
        String descripcion,
        String imagenUrl,
        Integer stockUnidades,
        Boolean esRetornable,
        Boolean activo,
        List<PresentacionResponse> presentaciones
) {
}

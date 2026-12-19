package com.labirroteca.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ProductoRequest(
        @NotNull(message = "La categoría es obligatoria.")
        Long categoriaId,

        @NotBlank(message = "El nombre del producto es obligatorio.")
        @Size(max = 150, message = "El nombre no puede superar los 150 caracteres.")
        String nombre,

        @NotBlank(message = "La marca es obligatoria.")
        @Size(max = 100, message = "La marca no puede superar los 100 caracteres.")
        String marca,

        String descripcion,

        @Size(max = 500, message = "La URL de imagen no puede superar los 500 caracteres.")
        String imagenUrl,

        @NotNull(message = "El stock inicial es obligatorio.")
        @Min(value = 0, message = "El stock no puede ser negativo.")
        Integer stockUnidades,

        Boolean esRetornable,

        Boolean activo,

        @Valid
        List<PresentacionInicialRequest> presentaciones
) {
}

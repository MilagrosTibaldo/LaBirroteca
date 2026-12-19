package com.labirroteca.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record PresentacionRequest(
        @NotNull(message = "El ID de producto es obligatorio.")
        Long productoId,

        @NotBlank(message = "El nombre de la presentación es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.")
        String nombre,

        @NotNull(message = "La cantidad de unidades es obligatoria.")
        @Positive(message = "La cantidad de unidades debe ser mayor a cero.")
        Integer cantidadUnidades,

        @NotNull(message = "El precio de venta es obligatorio.")
        @DecimalMin(value = "0.00", message = "El precio de venta no puede ser negativo.")
        BigDecimal precioVenta,

        @Size(max = 60, message = "El SKU no puede superar los 60 caracteres.")
        String sku,

        Boolean activo
) {
}

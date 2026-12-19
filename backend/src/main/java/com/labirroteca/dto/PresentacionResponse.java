package com.labirroteca.dto;

import java.math.BigDecimal;

public record PresentacionResponse(
        Long id,
        String nombre,
        Integer cantidadUnidades,
        BigDecimal precioVenta,
        String sku,
        Boolean activo,
        Boolean hayStock
) {
}

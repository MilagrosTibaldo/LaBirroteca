package com.labirroteca.dto;

import java.math.BigDecimal;

public record DetallePedidoResponse(
        Long id,
        Long presentacionId,
        Long productoId,
        String productoNombre,
        String presentacionNombre,
        Integer cantidadUnidadesPorPack,
        Integer cantidad,
        BigDecimal precioUnitarioHistorico,
        BigDecimal subtotal
) {
}

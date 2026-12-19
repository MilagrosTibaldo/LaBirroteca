package com.labirroteca.dto;

import com.labirroteca.entity.EstadoPedido;

import java.math.BigDecimal;

public record CrearPedidoWebResponse(
        Long id,
        String codigoOrden,
        EstadoPedido estado,
        BigDecimal total,
        String whatsappUrl
) {
}

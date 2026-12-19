package com.labirroteca.dto;

import com.labirroteca.entity.EstadoPedido;
import com.labirroteca.entity.MetodoPago;
import com.labirroteca.entity.OrigenPedido;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record PedidoResponse(
        Long id,
        String codigoOrden,
        OrigenPedido origen,
        String clienteNombre,
        String clienteTelefono,
        MetodoPago metodoPago,
        EstadoPedido estado,
        BigDecimal total,
        OffsetDateTime creadoEn,
        String adminNombre,
        String whatsappListoUrl,
        List<DetallePedidoResponse> detalles
) {
}

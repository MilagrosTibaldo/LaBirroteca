package com.labirroteca.dto;

import com.labirroteca.entity.MetodoPago;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CrearVentaPresencialRequest(
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres.")
        String clienteNombre,

        @Size(max = 30, message = "El teléfono no puede superar los 30 caracteres.")
        String clienteTelefono,

        @NotNull(message = "El método de pago es obligatorio.")
        MetodoPago metodoPago,

        @NotEmpty(message = "La venta debe contener al menos un ítem.")
        @Valid
        List<PedidoItemRequest> items
) {
}

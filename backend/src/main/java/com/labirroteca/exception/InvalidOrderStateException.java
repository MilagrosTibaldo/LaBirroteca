package com.labirroteca.exception;

import com.labirroteca.entity.EstadoPedido;

public class InvalidOrderStateException extends BusinessException {

    public InvalidOrderStateException(EstadoPedido actual, EstadoPedido destino) {
        super(String.format(
                "Transición de estado inválida: no se puede pasar de %s a %s.",
                actual, destino
        ));
    }

    public InvalidOrderStateException(String message) {
        super(message);
    }
}

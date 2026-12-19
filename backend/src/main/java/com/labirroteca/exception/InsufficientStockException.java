package com.labirroteca.exception;

public class InsufficientStockException extends BusinessException {

    public InsufficientStockException(String productoNombre, int disponible, int requerido) {
        super(String.format(
                "Stock insuficiente para '%s'. Disponible: %d unidades, requerido: %d unidades.",
                productoNombre, disponible, requerido
        ));
    }
}

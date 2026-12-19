package com.labirroteca.entity;

import com.labirroteca.exception.BusinessException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "presentacion")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Presentacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(name = "cantidad_unidades", nullable = false)
    private Integer cantidadUnidades;

    @Column(name = "precio_venta", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioVenta;

    @Column(nullable = false, unique = true, length = 60)
    private String sku;

    @Builder.Default
    @Column(nullable = false)
    private Boolean activo = true;

    // -------------------------------------------------------------------------
    // Métodos de dominio
    // -------------------------------------------------------------------------

    public int calcularUnidadesTotales(int cantidad) {
        if (cantidad <= 0) {
            throw new BusinessException("La cantidad solicitada debe ser mayor a cero.");
        }
        return this.cantidadUnidades * cantidad;
    }

    public BigDecimal calcularSubtotal(int cantidad) {
        if (cantidad <= 0) {
            throw new BusinessException("La cantidad solicitada debe ser mayor a cero.");
        }
        return this.precioVenta.multiply(BigDecimal.valueOf(cantidad));
    }

    public boolean hayStockDisponible(int cantidad) {
        return this.producto != null
                && this.producto.hayStockDisponible(calcularUnidadesTotales(cantidad));
    }
}

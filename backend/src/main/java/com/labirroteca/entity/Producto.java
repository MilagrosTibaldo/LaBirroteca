package com.labirroteca.entity;

import com.labirroteca.exception.BusinessException;
import com.labirroteca.exception.InsufficientStockException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "producto")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false, length = 150)
    private String nombre;

    @Column(nullable = false, length = 100)
    private String marca;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "imagen_url", length = 500)
    private String imagenUrl;

    @Builder.Default
    @Column(name = "stock_unidades", nullable = false)
    private Integer stockUnidades = 0;

    @Builder.Default
    @Column(name = "es_retornable", nullable = false)
    private Boolean esRetornable = false;

    @Builder.Default
    @Column(nullable = false)
    private Boolean activo = true;

    @Builder.Default
    @OneToMany(mappedBy = "producto", fetch = FetchType.LAZY)
    private List<Presentacion> presentaciones = new ArrayList<>();

    // -------------------------------------------------------------------------
    // Métodos de dominio (stock unificado en unidades sueltas)
    // -------------------------------------------------------------------------

    public boolean hayStockDisponible(int unidadesRequeridas) {
        return unidadesRequeridas > 0
                && this.stockUnidades != null
                && this.stockUnidades >= unidadesRequeridas;
    }

    public void descontarStock(int unidades) {
        if (unidades <= 0) {
            throw new BusinessException("La cantidad de unidades a descontar debe ser mayor a cero.");
        }
        if (!hayStockDisponible(unidades)) {
            int disponible = this.stockUnidades != null ? this.stockUnidades : 0;
            throw new InsufficientStockException(this.nombre, disponible, unidades);
        }
        this.stockUnidades -= unidades;
    }

    public void reponerStock(int unidades) {
        if (unidades <= 0) {
            throw new BusinessException("La cantidad de unidades a reponer debe ser mayor a cero.");
        }
        int actual = this.stockUnidades != null ? this.stockUnidades : 0;
        this.stockUnidades = actual + unidades;
    }

    public void actualizarStock(int nuevoStock) {
        if (nuevoStock < 0) {
            throw new BusinessException("El stock no puede ser negativo.");
        }
        this.stockUnidades = nuevoStock;
    }
}

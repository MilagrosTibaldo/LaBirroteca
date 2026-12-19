package com.labirroteca.entity;

import com.labirroteca.exception.BusinessException;
import com.labirroteca.exception.InvalidOrderStateException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pedido")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Pedido {

    private static final String CONSUMIDOR_FINAL = "Consumidor Final";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_orden", nullable = false, unique = true, length = 30)
    private String codigoOrden;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id")
    private Admin admin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrigenPedido origen;

    @Column(name = "cliente_nombre", nullable = false, length = 120)
    private String clienteNombre;

    @Column(name = "cliente_telefono", length = 30)
    private String clienteTelefono;

    @Enumerated(EnumType.STRING)
    @Column(name = "metodo_pago", nullable = false, length = 20)
    private MetodoPago metodoPago;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EstadoPedido estado;

    @Builder.Default
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "creado_en", nullable = false)
    private OffsetDateTime creadoEn;

    @Builder.Default
    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<DetallePedido> detalles = new ArrayList<>();

    @PrePersist
    void onCreate() {
        if (this.creadoEn == null) {
            this.creadoEn = OffsetDateTime.now();
        }
        if (this.clienteNombre == null || this.clienteNombre.isBlank()) {
            this.clienteNombre = CONSUMIDOR_FINAL;
        }
        if (this.total == null) {
            this.total = BigDecimal.ZERO;
        }
    }

    // -------------------------------------------------------------------------
    // Fábricas de dominio
    // -------------------------------------------------------------------------

    public static Pedido crearPedidoWeb(
            String codigoOrden,
            String clienteNombre,
            String clienteTelefono,
            MetodoPago metodoPago
    ) {
        if (clienteNombre == null || clienteNombre.isBlank()) {
            throw new BusinessException("El nombre del cliente es obligatorio para pedidos web.");
        }
        if (clienteTelefono == null || clienteTelefono.isBlank()) {
            throw new BusinessException("El teléfono del cliente es obligatorio para pedidos web.");
        }
        return Pedido.builder()
                .codigoOrden(codigoOrden)
                .origen(OrigenPedido.WEB_WSP)
                .clienteNombre(clienteNombre.trim())
                .clienteTelefono(clienteTelefono.trim())
                .metodoPago(metodoPago)
                .estado(EstadoPedido.PENDIENTE_WSP)
                .total(BigDecimal.ZERO)
                .creadoEn(OffsetDateTime.now())
                .build();
    }

    public static Pedido crearVentaPresencial(
            String codigoOrden,
            Admin admin,
            String clienteNombre,
            String clienteTelefono,
            MetodoPago metodoPago
    ) {
        String nombreFinal = (clienteNombre == null || clienteNombre.isBlank())
                ? CONSUMIDOR_FINAL
                : clienteNombre.trim();
        String telefonoFinal = (clienteTelefono == null || clienteTelefono.isBlank())
                ? null
                : clienteTelefono.trim();

        return Pedido.builder()
                .codigoOrden(codigoOrden)
                .admin(admin)
                .origen(OrigenPedido.PRESENCIAL)
                .clienteNombre(nombreFinal)
                .clienteTelefono(telefonoFinal)
                .metodoPago(metodoPago)
                .estado(EstadoPedido.ENTREGADO)
                .total(BigDecimal.ZERO)
                .creadoEn(OffsetDateTime.now())
                .build();
    }

    // -------------------------------------------------------------------------
    // Gestión de ítems
    // -------------------------------------------------------------------------

    public void agregarDetalle(Presentacion presentacion, int cantidad) {
        if (presentacion == null) {
            throw new BusinessException("La presentación no puede ser nula.");
        }
        if (!Boolean.TRUE.equals(presentacion.getActivo())
                || !Boolean.TRUE.equals(presentacion.getProducto().getActivo())) {
            throw new BusinessException("La presentación '" + presentacion.getNombre() + "' no está disponible.");
        }
        if (cantidad <= 0) {
            throw new BusinessException("La cantidad debe ser mayor a cero.");
        }

        BigDecimal precioHistorico = presentacion.getPrecioVenta();
        BigDecimal subtotal = presentacion.calcularSubtotal(cantidad);

        DetallePedido detalle = DetallePedido.builder()
                .pedido(this)
                .presentacion(presentacion)
                .cantidad(cantidad)
                .precioUnitarioHistorico(precioHistorico)
                .subtotal(subtotal)
                .build();

        this.detalles.add(detalle);
        this.total = this.total.add(subtotal);
    }

    // -------------------------------------------------------------------------
    // Máquina de estados y stock
    // -------------------------------------------------------------------------

    /**
     * Confirma un pedido WEB_WSP (PENDIENTE_WSP -> CONFIRMADO)
     * validando y descontando el stock real de cada producto.
     */
    public void confirmar(Admin adminConfirmador) {
        if (this.estado != EstadoPedido.PENDIENTE_WSP) {
            throw new InvalidOrderStateException(this.estado, EstadoPedido.CONFIRMADO);
        }
        if (this.detalles.isEmpty()) {
            throw new BusinessException("No se puede confirmar un pedido sin ítems.");
        }

        descontarStockDeDetalles();
        this.admin = adminConfirmador;
        this.estado = EstadoPedido.CONFIRMADO;
    }

    /**
     * Descuenta stock inmediatamente para ventas presenciales (mostrador).
     */
    public void descontarStockVentaPresencial() {
        if (this.origen != OrigenPedido.PRESENCIAL) {
            throw new BusinessException("Solo las ventas presenciales descuentan stock al crearse.");
        }
        if (this.detalles.isEmpty()) {
            throw new BusinessException("No se puede registrar una venta sin ítems.");
        }
        descontarStockDeDetalles();
    }

    public void marcarEnPreparacion() {
        if (this.estado != EstadoPedido.CONFIRMADO) {
            throw new InvalidOrderStateException(this.estado, EstadoPedido.EN_PREPARACION);
        }
        this.estado = EstadoPedido.EN_PREPARACION;
    }

    public void marcarListoParaRetirar() {
        if (this.estado != EstadoPedido.EN_PREPARACION) {
            throw new InvalidOrderStateException(this.estado, EstadoPedido.LISTO_PARA_RETIRAR);
        }
        this.estado = EstadoPedido.LISTO_PARA_RETIRAR;
    }

    public void marcarEntregado() {
        if (this.estado != EstadoPedido.LISTO_PARA_RETIRAR) {
            throw new InvalidOrderStateException(this.estado, EstadoPedido.ENTREGADO);
        }
        this.estado = EstadoPedido.ENTREGADO;
    }

    /**
     * Cancela el pedido.
     * - Si estaba en PENDIENTE_WSP, NO toca el stock (nunca se descontó).
     * - Si estaba en CONFIRMADO, EN_PREPARACION o LISTO_PARA_RETIRAR, repone el stock.
     * - Si ya estaba ENTREGADO o CANCELADO, rechaza la operación.
     */
    public void cancelar() {
        if (this.estado == EstadoPedido.ENTREGADO || this.estado == EstadoPedido.CANCELADO) {
            throw new InvalidOrderStateException(this.estado, EstadoPedido.CANCELADO);
        }

        boolean stockYaDescontado = this.estado == EstadoPedido.CONFIRMADO
                || this.estado == EstadoPedido.EN_PREPARACION
                || this.estado == EstadoPedido.LISTO_PARA_RETIRAR;

        if (stockYaDescontado) {
            for (DetallePedido detalle : this.detalles) {
                Producto producto = detalle.getPresentacion().getProducto();
                producto.reponerStock(detalle.calcularUnidadesTotales());
            }
        }

        this.estado = EstadoPedido.CANCELADO;
    }

    private void descontarStockDeDetalles() {
        for (DetallePedido detalle : this.detalles) {
            Producto producto = detalle.getPresentacion().getProducto();
            producto.descontarStock(detalle.calcularUnidadesTotales());
        }
    }
}

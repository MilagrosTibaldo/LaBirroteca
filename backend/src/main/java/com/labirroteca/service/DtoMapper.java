package com.labirroteca.service;

import com.labirroteca.dto.CategoriaResponse;
import com.labirroteca.dto.DetallePedidoResponse;
import com.labirroteca.dto.PedidoResponse;
import com.labirroteca.dto.PresentacionResponse;
import com.labirroteca.dto.ProductoResponse;
import com.labirroteca.entity.Categoria;
import com.labirroteca.entity.DetallePedido;
import com.labirroteca.entity.Pedido;
import com.labirroteca.entity.Presentacion;
import com.labirroteca.entity.Producto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DtoMapper {

    private final WhatsAppUrlBuilder whatsAppUrlBuilder;

    public CategoriaResponse toCategoriaResponse(Categoria c) {
        return new CategoriaResponse(
                c.getId(),
                c.getNombre(),
                c.getSlug(),
                c.getActiva()
        );
    }

    public PresentacionResponse toPresentacionResponse(Presentacion pr) {
        return new PresentacionResponse(
                pr.getId(),
                pr.getNombre(),
                pr.getCantidadUnidades(),
                pr.getPrecioVenta(),
                pr.getSku(),
                pr.getActivo(),
                pr.hayStockDisponible(1)
        );
    }

    public ProductoResponse toProductoResponse(Producto p, boolean soloPresentacionesActivas) {
        List<PresentacionResponse> presentaciones = p.getPresentaciones().stream()
                .filter(pr -> !soloPresentacionesActivas || Boolean.TRUE.equals(pr.getActivo()))
                .sorted(Comparator.comparing(Presentacion::getCantidadUnidades)
                        .thenComparing(Presentacion::getId))
                .map(this::toPresentacionResponse)
                .toList();

        return new ProductoResponse(
                p.getId(),
                p.getCategoria().getId(),
                p.getCategoria().getNombre(),
                p.getCategoria().getSlug(),
                p.getNombre(),
                p.getMarca(),
                p.getDescripcion(),
                p.getImagenUrl(),
                p.getStockUnidades(),
                p.getEsRetornable(),
                p.getActivo(),
                presentaciones
        );
    }

    public DetallePedidoResponse toDetallePedidoResponse(DetallePedido d) {
        return new DetallePedidoResponse(
                d.getId(),
                d.getPresentacion().getId(),
                d.getPresentacion().getProducto().getId(),
                d.getPresentacion().getProducto().getNombre(),
                d.getPresentacion().getNombre(),
                d.getPresentacion().getCantidadUnidades(),
                d.getCantidad(),
                d.getPrecioUnitarioHistorico(),
                d.getSubtotal()
        );
    }

    public PedidoResponse toPedidoResponse(Pedido pedido) {
        List<DetallePedidoResponse> detalles = pedido.getDetalles().stream()
                .map(this::toDetallePedidoResponse)
                .toList();

        String adminNombre = pedido.getAdmin() != null ? pedido.getAdmin().getNombre() : null;
        String whatsappListoUrl = whatsAppUrlBuilder.buildPedidoListoUrl(pedido);

        return new PedidoResponse(
                pedido.getId(),
                pedido.getCodigoOrden(),
                pedido.getOrigen(),
                pedido.getClienteNombre(),
                pedido.getClienteTelefono(),
                pedido.getMetodoPago(),
                pedido.getEstado(),
                pedido.getTotal(),
                pedido.getCreadoEn(),
                adminNombre,
                whatsappListoUrl,
                detalles
        );
    }
}

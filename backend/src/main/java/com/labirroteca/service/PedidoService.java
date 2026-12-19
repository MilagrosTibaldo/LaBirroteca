package com.labirroteca.service;

import com.labirroteca.dto.CrearPedidoWebRequest;
import com.labirroteca.dto.CrearPedidoWebResponse;
import com.labirroteca.dto.CrearVentaPresencialRequest;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.PedidoItemRequest;
import com.labirroteca.dto.PedidoResponse;
import com.labirroteca.entity.Admin;
import com.labirroteca.entity.DetallePedido;
import com.labirroteca.entity.EstadoPedido;
import com.labirroteca.entity.OrigenPedido;
import com.labirroteca.entity.Pedido;
import com.labirroteca.entity.Presentacion;
import com.labirroteca.exception.ResourceNotFoundException;
import com.labirroteca.repository.AdminRepository;
import com.labirroteca.repository.PedidoRepository;
import com.labirroteca.repository.PresentacionRepository;
import com.labirroteca.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PedidoService {

    private final PedidoRepository pedidoRepository;
    private final PresentacionRepository presentacionRepository;
    private final ProductoRepository productoRepository;
    private final AdminRepository adminRepository;
    private final WhatsAppUrlBuilder whatsAppUrlBuilder;
    private final DtoMapper dtoMapper;

    @Value("${app.order.code-prefix:BEB}")
    private String orderCodePrefix;

    // -------------------------------------------------------------------------
    // Canal 1: Pedido Web vía WhatsApp (público, sin descontar stock todavía)
    // -------------------------------------------------------------------------

    @Transactional
    public CrearPedidoWebResponse crearPedidoWeb(CrearPedidoWebRequest request) {
        Map<Long, Integer> cantidadesPorPresentacion = consolidarItems(request.items());
        Map<Long, Presentacion> presentaciones = cargarPresentacionesConProducto(cantidadesPorPresentacion.keySet());

        String codigoOrden = generarCodigoOrden();
        Pedido pedido = Pedido.crearPedidoWeb(
                codigoOrden,
                request.clienteNombre(),
                request.clienteTelefono(),
                request.metodoPago()
        );

        for (Map.Entry<Long, Integer> entry : cantidadesPorPresentacion.entrySet()) {
            Presentacion presentacion = obtenerPresentacionOError(presentaciones, entry.getKey());
            pedido.agregarDetalle(presentacion, entry.getValue());
        }

        Pedido guardado = pedidoRepository.save(pedido);
        String whatsappUrl = whatsAppUrlBuilder.buildPedidoWebUrl(guardado);

        return new CrearPedidoWebResponse(
                guardado.getId(),
                guardado.getCodigoOrden(),
                guardado.getEstado(),
                guardado.getTotal(),
                whatsappUrl
        );
    }

    // -------------------------------------------------------------------------
    // Canal 2: Venta presencial / mostrador (admin, ENTREGADO + descuenta stock)
    // -------------------------------------------------------------------------

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public PedidoResponse crearVentaPresencial(CrearVentaPresencialRequest request, String adminEmail) {
        Admin admin = buscarAdminActivo(adminEmail);
        Map<Long, Integer> cantidadesPorPresentacion = consolidarItems(request.items());
        Map<Long, Presentacion> presentaciones = cargarPresentacionesConProducto(cantidadesPorPresentacion.keySet());

        // Bloqueo pesimista sobre los productos involucrados antes de descontar stock
        Set<Long> productoIds = presentaciones.values().stream()
                .map(pr -> pr.getProducto().getId())
                .collect(Collectors.toSet());
        productoRepository.findAllByIdInForUpdate(productoIds);

        String codigoOrden = generarCodigoOrden();
        Pedido pedido = Pedido.crearVentaPresencial(
                codigoOrden,
                admin,
                request.clienteNombre(),
                request.clienteTelefono(),
                request.metodoPago()
        );

        for (Map.Entry<Long, Integer> entry : cantidadesPorPresentacion.entrySet()) {
            Presentacion presentacion = obtenerPresentacionOError(presentaciones, entry.getKey());
            pedido.agregarDetalle(presentacion, entry.getValue());
        }

        pedido.descontarStockVentaPresencial();

        Pedido guardado = pedidoRepository.save(pedido);
        return dtoMapper.toPedidoResponse(guardado);
    }

    // -------------------------------------------------------------------------
    // Transiciones de estado (Admin)
    // -------------------------------------------------------------------------

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public PedidoResponse confirmarPedido(Long pedidoId, String adminEmail) {
        Admin admin = buscarAdminActivo(adminEmail);
        Pedido pedido = buscarPedidoConDetalles(pedidoId);

        bloquearProductosDelPedido(pedido);
        pedido.confirmar(admin);

        return dtoMapper.toPedidoResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    public PedidoResponse marcarEnPreparacion(Long pedidoId) {
        Pedido pedido = buscarPedidoConDetalles(pedidoId);
        pedido.marcarEnPreparacion();
        return dtoMapper.toPedidoResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    public PedidoResponse marcarListoParaRetirar(Long pedidoId) {
        Pedido pedido = buscarPedidoConDetalles(pedidoId);
        pedido.marcarListoParaRetirar();
        return dtoMapper.toPedidoResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    public PedidoResponse marcarEntregado(Long pedidoId) {
        Pedido pedido = buscarPedidoConDetalles(pedidoId);
        pedido.marcarEntregado();
        return dtoMapper.toPedidoResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public PedidoResponse cancelarPedido(Long pedidoId) {
        Pedido pedido = buscarPedidoConDetalles(pedidoId);

        if (pedido.getEstado() != EstadoPedido.PENDIENTE_WSP) {
            bloquearProductosDelPedido(pedido);
        }
        pedido.cancelar();

        return dtoMapper.toPedidoResponse(pedidoRepository.save(pedido));
    }

    // -------------------------------------------------------------------------
    // Consultas (Admin)
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<PedidoResponse> listarPedidos(
            EstadoPedido estado,
            OrigenPedido origen,
            String busqueda,
            Pageable pageable
    ) {
        String busquedaFiltro = busqueda == null ? "" : busqueda.trim();
        Page<Long> pageIds = pedidoRepository.findPedidoIds(estado, origen, busquedaFiltro, pageable);

        if (pageIds.isEmpty()) {
            return PageResponse.of(List.of(), pageIds);
        }

        Map<Long, Pedido> pedidosPorId = pedidoRepository
                .findAllWithDetallesByIdIn(pageIds.getContent())
                .stream()
                .collect(Collectors.toMap(Pedido::getId, Function.identity()));

        List<PedidoResponse> content = pageIds.getContent().stream()
                .map(pedidosPorId::get)
                .filter(Objects::nonNull)
                .map(dtoMapper::toPedidoResponse)
                .toList();

        return PageResponse.of(content, pageIds);
    }

    @Transactional(readOnly = true)
    public PedidoResponse obtenerPedidoPorId(Long pedidoId) {
        return dtoMapper.toPedidoResponse(buscarPedidoConDetalles(pedidoId));
    }

    // -------------------------------------------------------------------------
    // Helpers privados
    // -------------------------------------------------------------------------

    private Map<Long, Integer> consolidarItems(List<PedidoItemRequest> items) {
        Map<Long, Integer> consolidado = new LinkedHashMap<>();
        for (PedidoItemRequest item : items) {
            consolidado.merge(item.presentacionId(), item.cantidad(), Integer::sum);
        }
        return consolidado;
    }

    private Map<Long, Presentacion> cargarPresentacionesConProducto(Set<Long> ids) {
        return presentacionRepository.findAllWithProductoByIdIn(ids).stream()
                .collect(Collectors.toMap(Presentacion::getId, Function.identity()));
    }

    private Presentacion obtenerPresentacionOError(Map<Long, Presentacion> mapa, Long id) {
        Presentacion presentacion = mapa.get(id);
        if (presentacion == null) {
            throw new ResourceNotFoundException("Presentación no encontrada: " + id);
        }
        return presentacion;
    }

    private void bloquearProductosDelPedido(Pedido pedido) {
        Set<Long> productoIds = pedido.getDetalles().stream()
                .map(DetallePedido::getPresentacion)
                .map(Presentacion::getProducto)
                .map(p -> p.getId())
                .collect(Collectors.toSet());
        if (!productoIds.isEmpty()) {
            productoRepository.findAllByIdInForUpdate(productoIds);
        }
    }

    private Pedido buscarPedidoConDetalles(Long pedidoId) {
        return pedidoRepository.findWithDetallesById(pedidoId)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado: " + pedidoId));
    }

    private Admin buscarAdminActivo(String email) {
        return adminRepository.findByEmailIgnoreCaseAndActivoTrue(email)
                .orElseThrow(() -> new ResourceNotFoundException("Administrador no encontrado o inactivo."));
    }

    private String generarCodigoOrden() {
        Long secuencia = pedidoRepository.obtenerSiguienteNumeroOrden();
        return orderCodePrefix + "-" + secuencia;
    }
}

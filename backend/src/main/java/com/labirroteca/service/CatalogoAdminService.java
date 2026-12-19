package com.labirroteca.service;

import com.labirroteca.dto.ActualizarStockRequest;
import com.labirroteca.dto.CategoriaRequest;
import com.labirroteca.dto.CategoriaResponse;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.PresentacionInicialRequest;
import com.labirroteca.dto.PresentacionRequest;
import com.labirroteca.dto.PresentacionResponse;
import com.labirroteca.dto.ProductoRequest;
import com.labirroteca.dto.ProductoResponse;
import com.labirroteca.entity.Categoria;
import com.labirroteca.entity.Presentacion;
import com.labirroteca.entity.Producto;
import com.labirroteca.exception.BusinessException;
import com.labirroteca.exception.ResourceNotFoundException;
import com.labirroteca.repository.CategoriaRepository;
import com.labirroteca.repository.PresentacionRepository;
import com.labirroteca.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogoAdminService {

    private final CategoriaRepository categoriaRepository;
    private final ProductoRepository productoRepository;
    private final PresentacionRepository presentacionRepository;
    private final DtoMapper dtoMapper;

    // -------------------------------------------------------------------------
    // Categorías
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listarCategorias() {
        return categoriaRepository.findAllByOrderByNombreAsc().stream()
                .map(dtoMapper::toCategoriaResponse)
                .toList();
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATEGORIAS_PUBLICAS, CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public CategoriaResponse crearCategoria(CategoriaRequest request) {
        String nombre = request.nombre().trim();
        String slug = generarSlug(request.slug() != null && !request.slug().isBlank() ? request.slug() : nombre);

        if (categoriaRepository.existsByNombreIgnoreCase(nombre)) {
            throw new BusinessException("Ya existe una categoría con el nombre '" + nombre + "'.");
        }
        if (categoriaRepository.existsBySlugIgnoreCase(slug)) {
            throw new BusinessException("Ya existe una categoría con el slug '" + slug + "'.");
        }

        Categoria categoria = Categoria.builder()
                .nombre(nombre)
                .slug(slug)
                .activa(request.activa() != null ? request.activa() : true)
                .build();

        return dtoMapper.toCategoriaResponse(categoriaRepository.save(categoria));
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATEGORIAS_PUBLICAS, CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public CategoriaResponse actualizarCategoria(Long id, CategoriaRequest request) {
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada: " + id));

        String nombre = request.nombre().trim();
        String slug = generarSlug(request.slug() != null && !request.slug().isBlank() ? request.slug() : nombre);

        if (categoriaRepository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new BusinessException("Ya existe otra categoría con el nombre '" + nombre + "'.");
        }
        if (categoriaRepository.existsBySlugIgnoreCaseAndIdNot(slug, id)) {
            throw new BusinessException("Ya existe otra categoría con el slug '" + slug + "'.");
        }

        categoria.setNombre(nombre);
        categoria.setSlug(slug);
        if (request.activa() != null) {
            categoria.setActiva(request.activa());
        }

        return dtoMapper.toCategoriaResponse(categoriaRepository.save(categoria));
    }

    // -------------------------------------------------------------------------
    // Productos
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<ProductoResponse> listarProductos(
            Long categoriaId,
            Boolean activo,
            String busqueda,
            Pageable pageable
    ) {
        String busquedaFiltro = busqueda == null ? "" : busqueda.trim();
        Page<Long> pageIds = productoRepository.findAdminProductIds(
                categoriaId, activo, busquedaFiltro, pageable
        );

        if (pageIds.isEmpty()) {
            return PageResponse.of(List.of(), pageIds);
        }

        Map<Long, Producto> productosPorId = productoRepository
                .findAllWithCategoriaAndPresentacionesByIdIn(pageIds.getContent())
                .stream()
                .collect(Collectors.toMap(Producto::getId, Function.identity()));

        List<ProductoResponse> content = pageIds.getContent().stream()
                .map(productosPorId::get)
                .filter(Objects::nonNull)
                .map(p -> dtoMapper.toProductoResponse(p, false))
                .toList();

        return PageResponse.of(content, pageIds);
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtenerProductoPorId(Long id) {
        Producto producto = productoRepository.findWithCategoriaAndPresentacionesById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + id));
        return dtoMapper.toProductoResponse(producto, false);
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public ProductoResponse crearProducto(ProductoRequest request) {
        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada: " + request.categoriaId()));

        Producto producto = Producto.builder()
                .categoria(categoria)
                .nombre(request.nombre().trim())
                .marca(request.marca().trim())
                .descripcion(request.descripcion() != null ? request.descripcion().trim() : null)
                .imagenUrl(request.imagenUrl() != null ? request.imagenUrl().trim() : null)
                .stockUnidades(request.stockUnidades())
                .esRetornable(request.esRetornable() != null ? request.esRetornable() : false)
                .activo(request.activo() != null ? request.activo() : true)
                .build();

        Producto guardado = productoRepository.save(producto);

        if (request.presentaciones() != null && !request.presentaciones().isEmpty()) {
            for (PresentacionInicialRequest presReq : request.presentaciones()) {
                String sku = (presReq.sku() != null && !presReq.sku().isBlank())
                        ? presReq.sku().trim().toUpperCase(Locale.ROOT)
                        : generarSkuUnico(guardado.getId(), presReq.cantidadUnidades());

                if (presentacionRepository.existsBySkuIgnoreCase(sku)) {
                    throw new BusinessException("Ya existe una presentación con el SKU '" + sku + "'.");
                }

                Presentacion presentacion = Presentacion.builder()
                        .producto(guardado)
                        .nombre(presReq.nombre().trim())
                        .cantidadUnidades(presReq.cantidadUnidades())
                        .precioVenta(presReq.precioVenta())
                        .sku(sku)
                        .activo(presReq.activo() != null ? presReq.activo() : true)
                        .build();

                guardado.getPresentaciones().add(presentacionRepository.save(presentacion));
            }
        }

        return dtoMapper.toProductoResponse(guardado, false);
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public ProductoResponse actualizarProducto(Long id, ProductoRequest request) {
        Producto producto = productoRepository.findWithCategoriaAndPresentacionesById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + id));

        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada: " + request.categoriaId()));

        producto.setCategoria(categoria);
        producto.setNombre(request.nombre().trim());
        producto.setMarca(request.marca().trim());
        producto.setDescripcion(request.descripcion() != null ? request.descripcion().trim() : null);
        producto.setImagenUrl(request.imagenUrl() != null ? request.imagenUrl().trim() : null);
        producto.actualizarStock(request.stockUnidades());
        if (request.esRetornable() != null) {
            producto.setEsRetornable(request.esRetornable());
        }
        if (request.activo() != null) {
            producto.setActivo(request.activo());
        }

        return dtoMapper.toProductoResponse(productoRepository.save(producto), false);
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public ProductoResponse actualizarStock(Long productoId, ActualizarStockRequest request) {
        Producto producto = productoRepository.findWithCategoriaAndPresentacionesById(productoId)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + productoId));

        producto.actualizarStock(request.stockUnidades());
        return dtoMapper.toProductoResponse(productoRepository.save(producto), false);
    }

    /**
     * Eliminación inteligente:
     * - Si el producto nunca fue vendido en un pedido, se elimina físicamente junto a sus presentaciones.
     * - Si ya tiene historial en pedidos, se desactiva (baja lógica) para preservar la integridad contable.
     */
    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public Map<String, Object> eliminarProducto(Long productoId) {
        Producto producto = productoRepository.findWithCategoriaAndPresentacionesById(productoId)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + productoId));

        boolean tienePedidos = presentacionRepository.existsEnPedidosByProductoId(productoId);
        if (tienePedidos) {
            producto.setActivo(false);
            producto.getPresentaciones().forEach(pr -> pr.setActivo(false));
            productoRepository.save(producto);
            return Map.of(
                    "eliminadoFisicamente", false,
                    "mensaje", "El producto \"" + producto.getNombre()
                            + "\" tiene pedidos registrados: fue desactivado para conservar el historial."
            );
        }

        presentacionRepository.deleteAll(producto.getPresentaciones());
        producto.getPresentaciones().clear();
        presentacionRepository.flush();
        productoRepository.delete(producto);
        return Map.of(
                "eliminadoFisicamente", true,
                "mensaje", "Producto \"" + producto.getNombre() + "\" eliminado definitivamente."
        );
    }

    // -------------------------------------------------------------------------
    // Presentaciones
    // -------------------------------------------------------------------------

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public PresentacionResponse crearPresentacion(PresentacionRequest request) {
        Producto producto = productoRepository.findById(request.productoId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + request.productoId()));

        String sku = (request.sku() != null && !request.sku().isBlank())
                ? request.sku().trim().toUpperCase(Locale.ROOT)
                : generarSkuUnico(producto.getId(), request.cantidadUnidades());

        if (presentacionRepository.existsBySkuIgnoreCase(sku)) {
            throw new BusinessException("Ya existe una presentación con el SKU '" + sku + "'.");
        }

        Presentacion presentacion = Presentacion.builder()
                .producto(producto)
                .nombre(request.nombre().trim())
                .cantidadUnidades(request.cantidadUnidades())
                .precioVenta(request.precioVenta())
                .sku(sku)
                .activo(request.activo() != null ? request.activo() : true)
                .build();

        return dtoMapper.toPresentacionResponse(presentacionRepository.save(presentacion));
    }

    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public PresentacionResponse actualizarPresentacion(Long id, PresentacionRequest request) {
        Presentacion presentacion = presentacionRepository.findWithProductoById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Presentación no encontrada: " + id));

        if (request.sku() != null && !request.sku().isBlank()) {
            String sku = request.sku().trim().toUpperCase(Locale.ROOT);
            if (presentacionRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
                throw new BusinessException("Ya existe otra presentación con el SKU '" + sku + "'.");
            }
            presentacion.setSku(sku);
        }

        if (!presentacion.getProducto().getId().equals(request.productoId())) {
            Producto nuevoProducto = productoRepository.findById(request.productoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + request.productoId()));
            presentacion.setProducto(nuevoProducto);
        }

        presentacion.setNombre(request.nombre().trim());
        presentacion.setCantidadUnidades(request.cantidadUnidades());
        presentacion.setPrecioVenta(request.precioVenta());
        if (request.activo() != null) {
            presentacion.setActivo(request.activo());
        }

        return dtoMapper.toPresentacionResponse(presentacionRepository.save(presentacion));
    }

    /**
     * Eliminación inteligente de presentación:
     * - Si nunca apareció en un pedido, se elimina físicamente.
     * - Si tiene pedidos históricos, se desactiva para conservar el historial contable.
     */
    @Transactional
    @CacheEvict(
            value = {CacheNames.CATALOGO_PUBLICO, CacheNames.PRODUCTO_DETALLE},
            allEntries = true
    )
    public Map<String, Object> eliminarPresentacion(Long id) {
        Presentacion presentacion = presentacionRepository.findWithProductoById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Presentación no encontrada: " + id));

        boolean tienePedidos = presentacionRepository.existsEnPedidosByPresentacionId(id);
        if (tienePedidos) {
            presentacion.setActivo(false);
            presentacionRepository.save(presentacion);
            return Map.of(
                    "eliminadoFisicamente", false,
                    "mensaje", "La presentación \"" + presentacion.getNombre()
                            + "\" tiene pedidos registrados: fue desactivada para conservar el historial."
            );
        }

        presentacionRepository.delete(presentacion);
        return Map.of(
                "eliminadoFisicamente", true,
                "mensaje", "Presentación \"" + presentacion.getNombre() + "\" eliminada definitivamente."
        );
    }

    private String generarSkuUnico(Long productoId, Integer cantidadUnidades) {
        String sku;
        do {
            String sufijo = UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
            sku = "P" + productoId + "-X" + cantidadUnidades + "-" + sufijo;
        } while (presentacionRepository.existsBySkuIgnoreCase(sku));
        return sku;
    }

    private String generarSlug(String texto) {
        String sinAcentos = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return sinAcentos.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }
}

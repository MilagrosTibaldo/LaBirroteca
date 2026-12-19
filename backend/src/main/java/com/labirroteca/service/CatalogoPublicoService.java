package com.labirroteca.service;

import com.labirroteca.dto.CategoriaResponse;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.ProductoResponse;
import com.labirroteca.entity.Producto;
import com.labirroteca.exception.ResourceNotFoundException;
import com.labirroteca.repository.CategoriaRepository;
import com.labirroteca.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogoPublicoService {

    private final CategoriaRepository categoriaRepository;
    private final ProductoRepository productoRepository;
    private final DtoMapper dtoMapper;

    @Cacheable(value = CacheNames.CATEGORIAS_PUBLICAS)
    public List<CategoriaResponse> listarCategoriasActivas() {
        return categoriaRepository.findByActivaTrueOrderByNombreAsc().stream()
                .map(dtoMapper::toCategoriaResponse)
                .toList();
    }

    @Cacheable(
            value = CacheNames.CATALOGO_PUBLICO,
            key = "T(String).format('%s|%s|%s|%d|%d|%s', "
                    + "#categoriaSlug != null ? #categoriaSlug.trim().toLowerCase() : '', "
                    + "#marca != null ? #marca.trim().toLowerCase() : '', "
                    + "#busqueda != null ? #busqueda.trim().toLowerCase() : '', "
                    + "#pageable.pageNumber, #pageable.pageSize, #pageable.sort.toString())"
    )
    public PageResponse<ProductoResponse> listarProductos(
            String categoriaSlug,
            String marca,
            String busqueda,
            Pageable pageable
    ) {
        String slugFiltro = normalizar(categoriaSlug);
        String marcaFiltro = normalizar(marca);
        String busquedaFiltro = normalizar(busqueda);

        Page<Long> pageIds = productoRepository.findPublicProductIds(
                slugFiltro, marcaFiltro, busquedaFiltro, pageable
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
                .map(p -> dtoMapper.toProductoResponse(p, true))
                .toList();

        return PageResponse.of(content, pageIds);
    }

    @Cacheable(value = CacheNames.PRODUCTO_DETALLE, key = "#id")
    public ProductoResponse obtenerProductoPorId(Long id) {
        Producto producto = productoRepository.findWithCategoriaAndPresentacionesById(id)
                .filter(p -> Boolean.TRUE.equals(p.getActivo())
                        && Boolean.TRUE.equals(p.getCategoria().getActiva()))
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + id));

        return dtoMapper.toProductoResponse(producto, true);
    }

    private String normalizar(String valor) {
        return valor == null ? "" : valor.trim();
    }
}

package com.labirroteca.controller.publico;

import com.labirroteca.dto.CategoriaResponse;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.ProductoResponse;
import com.labirroteca.service.CatalogoPublicoService;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/catalogo")
public class CatalogoPublicoController {

    private final CatalogoPublicoService catalogoService;

    public CatalogoPublicoController(CatalogoPublicoService catalogoService) {
        this.catalogoService = catalogoService;
    }

    @GetMapping("/categorias")
    public List<CategoriaResponse> obtenerCategoriasActivas() {
        return catalogoService.listarCategoriasActivas();
    }

    @GetMapping("/productos")
    public PageResponse<ProductoResponse> buscarProductos(
            @RequestParam(name = "categoria", required = false) String categoriaSlug,
            @RequestParam(name = "marca", required = false) String marca,
            @RequestParam(name = "q", required = false) String query,
            @PageableDefault(size = 12, sort = "nombre", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return catalogoService.listarProductos(categoriaSlug, marca, query, pageable);
    }

    @GetMapping("/productos/{productoId}")
    public ProductoResponse obtenerDetalleProducto(@PathVariable Long productoId) {
        return catalogoService.obtenerProductoPorId(productoId);
    }
}

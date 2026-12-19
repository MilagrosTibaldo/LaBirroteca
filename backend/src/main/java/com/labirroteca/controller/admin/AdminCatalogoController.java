package com.labirroteca.controller.admin;

import com.labirroteca.dto.ActualizarStockRequest;
import com.labirroteca.dto.CategoriaRequest;
import com.labirroteca.dto.CategoriaResponse;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.PresentacionRequest;
import com.labirroteca.dto.PresentacionResponse;
import com.labirroteca.dto.ProductoRequest;
import com.labirroteca.dto.ProductoResponse;
import com.labirroteca.service.CatalogoAdminService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminCatalogoController {

    private final CatalogoAdminService catalogoAdmin;

    public AdminCatalogoController(CatalogoAdminService catalogoAdmin) {
        this.catalogoAdmin = catalogoAdmin;
    }

    // -------------------------------------------------------------------------
    // Categorías
    // -------------------------------------------------------------------------

    @GetMapping("/categorias")
    public List<CategoriaResponse> listarCategorias() {
        return catalogoAdmin.listarCategorias();
    }

    @PostMapping("/categorias")
    public ResponseEntity<CategoriaResponse> crearCategoria(@Valid @RequestBody CategoriaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogoAdmin.crearCategoria(req));
    }

    @PutMapping("/categorias/{id}")
    public CategoriaResponse actualizarCategoria(
            @PathVariable Long id,
            @Valid @RequestBody CategoriaRequest req
    ) {
        return catalogoAdmin.actualizarCategoria(id, req);
    }

    // -------------------------------------------------------------------------
    // Productos y stock unificado
    // -------------------------------------------------------------------------

    @GetMapping("/productos")
    public PageResponse<ProductoResponse> listarProductos(
            @RequestParam(required = false) Long categoriaId,
            @RequestParam(required = false) Boolean activo,
            @RequestParam(name = "q", required = false) String busqueda,
            @PageableDefault(size = 20, sort = "nombre", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return catalogoAdmin.listarProductos(categoriaId, activo, busqueda, pageable);
    }

    @GetMapping("/productos/{id}")
    public ProductoResponse obtenerProducto(@PathVariable Long id) {
        return catalogoAdmin.obtenerProductoPorId(id);
    }

    @PostMapping("/productos")
    public ResponseEntity<ProductoResponse> crearProducto(@Valid @RequestBody ProductoRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogoAdmin.crearProducto(req));
    }

    @PutMapping("/productos/{id}")
    public ProductoResponse actualizarProducto(
            @PathVariable Long id,
            @Valid @RequestBody ProductoRequest req
    ) {
        return catalogoAdmin.actualizarProducto(id, req);
    }

    @PatchMapping("/productos/{id}/stock")
    public ProductoResponse actualizarStock(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarStockRequest req
    ) {
        return catalogoAdmin.actualizarStock(id, req);
    }

    @DeleteMapping("/productos/{id}")
    public Map<String, Object> eliminarProducto(@PathVariable Long id) {
        return catalogoAdmin.eliminarProducto(id);
    }

    // -------------------------------------------------------------------------
    // Presentaciones
    // -------------------------------------------------------------------------

    @PostMapping("/presentaciones")
    public ResponseEntity<PresentacionResponse> crearPresentacion(@Valid @RequestBody PresentacionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogoAdmin.crearPresentacion(req));
    }

    @PutMapping("/presentaciones/{id}")
    public PresentacionResponse actualizarPresentacion(
            @PathVariable Long id,
            @Valid @RequestBody PresentacionRequest req
    ) {
        return catalogoAdmin.actualizarPresentacion(id, req);
    }

    @DeleteMapping("/presentaciones/{id}")
    public Map<String, Object> eliminarPresentacion(@PathVariable Long id) {
        return catalogoAdmin.eliminarPresentacion(id);
    }
}

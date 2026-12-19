package com.labirroteca.controller.admin;

import com.labirroteca.dto.CrearVentaPresencialRequest;
import com.labirroteca.dto.PageResponse;
import com.labirroteca.dto.PedidoResponse;
import com.labirroteca.entity.EstadoPedido;
import com.labirroteca.entity.OrigenPedido;
import com.labirroteca.service.PedidoService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/pedidos")
public class AdminPedidoController {

    private final PedidoService pedidoService;

    public AdminPedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @GetMapping
    public PageResponse<PedidoResponse> listarPedidos(
            @RequestParam(required = false) EstadoPedido estado,
            @RequestParam(required = false) OrigenPedido origen,
            @RequestParam(name = "q", required = false) String busqueda,
            @PageableDefault(size = 20, sort = "creadoEn", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return pedidoService.listarPedidos(estado, origen, busqueda, pageable);
    }

    @GetMapping("/{id}")
    public PedidoResponse obtenerPedido(@PathVariable Long id) {
        return pedidoService.obtenerPedidoPorId(id);
    }

    @PostMapping("/presencial")
    public ResponseEntity<PedidoResponse> registrarVentaPresencial(
            @Valid @RequestBody CrearVentaPresencialRequest request,
            Authentication authentication
    ) {
        PedidoResponse response = pedidoService.crearVentaPresencial(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/{id}/confirmar")
    public PedidoResponse confirmarPedido(@PathVariable Long id, Authentication authentication) {
        return pedidoService.confirmarPedido(id, authentication.getName());
    }

    @PatchMapping("/{id}/en-preparacion")
    public PedidoResponse marcarEnPreparacion(@PathVariable Long id) {
        return pedidoService.marcarEnPreparacion(id);
    }

    @PatchMapping("/{id}/listo-para-retirar")
    public PedidoResponse marcarListoParaRetirar(@PathVariable Long id) {
        return pedidoService.marcarListoParaRetirar(id);
    }

    @PatchMapping("/{id}/entregar")
    public PedidoResponse marcarEntregado(@PathVariable Long id) {
        return pedidoService.marcarEntregado(id);
    }

    @PatchMapping("/{id}/cancelar")
    public PedidoResponse cancelarPedido(@PathVariable Long id) {
        return pedidoService.cancelarPedido(id);
    }
}

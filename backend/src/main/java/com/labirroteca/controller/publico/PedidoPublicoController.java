package com.labirroteca.controller.publico;

import com.labirroteca.dto.CrearPedidoWebRequest;
import com.labirroteca.dto.CrearPedidoWebResponse;
import com.labirroteca.service.PedidoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.Map;

@RestController
public class PedidoPublicoController {

    private final PedidoService pedidoService;

    public PedidoPublicoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @PostMapping("/api/pedidos/web")
    public ResponseEntity<CrearPedidoWebResponse> registrarPedidoWeb(
            @Valid @RequestBody CrearPedidoWebRequest payload
    ) {
        CrearPedidoWebResponse respuesta = pedidoService.crearPedidoWeb(payload);
        return ResponseEntity.status(HttpStatus.CREATED).body(respuesta);
    }

    @GetMapping("/api/health")
    public Map<String, String> checkHealth() {
        return Map.of(
                "status", "UP",
                "app", "la-birroteca",
                "time", OffsetDateTime.now().toString()
        );
    }
}

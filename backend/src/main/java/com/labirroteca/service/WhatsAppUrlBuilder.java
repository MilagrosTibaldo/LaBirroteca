package com.labirroteca.service;

import com.labirroteca.entity.DetallePedido;
import com.labirroteca.entity.EstadoPedido;
import com.labirroteca.entity.Pedido;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;

@Component
public class WhatsAppUrlBuilder {

    private static final Locale LOCALE_AR = Locale.forLanguageTag("es-AR");

    private final String businessPhone;

    public WhatsAppUrlBuilder(@Value("${app.whatsapp.business-phone}") String businessPhone) {
        this.businessPhone = limpiarDigitos(businessPhone);
    }

    /**
     * Arma el link https://wa.me/{local}?text=... que abre el cliente al finalizar
     * su pedido web (estado PENDIENTE_WSP).
     */
    public String buildPedidoWebUrl(Pedido pedido) {
        StringBuilder sb = new StringBuilder();
        sb.append("¡Hola La Birroteca! Quiero confirmar mi pedido *")
                .append(pedido.getCodigoOrden())
                .append("*\n\n");

        sb.append("*Cliente:* ").append(pedido.getClienteNombre()).append("\n");
        sb.append("*Teléfono:* ").append(pedido.getClienteTelefono()).append("\n");
        sb.append("*Pago:* ").append(pedido.getMetodoPago().name()).append("\n");
        sb.append("*Modalidad:* Retiro en el local\n\n");

        sb.append("*Detalle del pedido:*\n");
        for (DetallePedido d : pedido.getDetalles()) {
            sb.append("• ")
                    .append(d.getCantidad())
                    .append("x ")
                    .append(d.getPresentacion().getProducto().getNombre())
                    .append(" (")
                    .append(d.getPresentacion().getNombre())
                    .append(") - ")
                    .append(formatearArs(d.getSubtotal()))
                    .append("\n");
        }

        sb.append("\n*Total estimado:* ").append(formatearArs(pedido.getTotal()));
        return buildWaMeUrl(this.businessPhone, sb.toString());
    }

    /**
     * Arma el link https://wa.me/{cliente}?text=... que usa el administrador
     * cuando el pedido pasa a LISTO_PARA_RETIRAR.
     */
    public String buildPedidoListoUrl(Pedido pedido) {
        if (pedido.getEstado() != EstadoPedido.LISTO_PARA_RETIRAR
                || pedido.getClienteTelefono() == null
                || pedido.getClienteTelefono().isBlank()) {
            return null;
        }

        String telefonoCliente = normalizarTelefonoArgentina(pedido.getClienteTelefono());
        if (telefonoCliente.isBlank()) {
            return null;
        }

        String mensaje = String.format(
                "¡Hola %s! Tu pedido *%s* de *La Birroteca* ya está *LISTO PARA RETIRAR* por el local. "
                        + "Total: %s (%s). ¡Te esperamos!",
                pedido.getClienteNombre(),
                pedido.getCodigoOrden(),
                formatearArs(pedido.getTotal()),
                pedido.getMetodoPago().name()
        );
        return buildWaMeUrl(telefonoCliente, mensaje);
    }

    private String buildWaMeUrl(String phone, String message) {
        String encoded = URLEncoder.encode(message, StandardCharsets.UTF_8)
                .replace("+", "%20");
        return "https://wa.me/" + phone + "?text=" + encoded;
    }

    private String normalizarTelefonoArgentina(String rawPhone) {
        String digits = limpiarDigitos(rawPhone);
        if (digits.isBlank()) {
            return "";
        }
        if (digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (digits.startsWith("549")) {
            return digits;
        }
        if (digits.startsWith("54")) {
            return "549" + digits.substring(2);
        }
        return "549" + digits;
    }

    private String limpiarDigitos(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("\\D", "");
    }

    private String formatearArs(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(LOCALE_AR);
        return nf.format(amount);
    }
}

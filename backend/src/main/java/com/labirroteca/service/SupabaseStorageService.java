package com.labirroteca.service;

import com.labirroteca.exception.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;

@Service
public class SupabaseStorageService {

    private static final long MAX_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/webp",
            "image/jpeg",
            "image/png"
    );

    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucket;
    private final RestClient restClient;

    public SupabaseStorageService(
            @Value("${app.supabase.url:}") String supabaseUrl,
            @Value("${app.supabase.service-role-key:}") String serviceRoleKey,
            @Value("${app.supabase.storage-bucket:productos}") String bucket
    ) {
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.serviceRoleKey = serviceRoleKey == null ? "" : serviceRoleKey.trim();
        this.bucket = bucket == null || bucket.isBlank() ? "productos" : bucket.trim();
        this.restClient = RestClient.create();
    }

    public String subirImagenProducto(MultipartFile file) {
        if (supabaseUrl.isBlank() || serviceRoleKey.isBlank()
                || serviceRoleKey.startsWith("PONER_TU_")) {
            throw new BusinessException(
                    "Supabase Storage no está configurado en el backend. Revisá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env."
            );
        }

        if (file == null || file.isEmpty()) {
            throw new BusinessException("El archivo de imagen está vacío.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException("La imagen supera el tamaño máximo permitido (5 MB).");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new BusinessException("Formato no permitido. Solo se aceptan imágenes WebP, JPG o PNG.");
        }

        String extension = switch (contentType.toLowerCase()) {
            case "image/webp" -> "webp";
            case "image/png" -> "png";
            default -> "jpg";
        };
        String objectPath = "prod-" + UUID.randomUUID() + "." + extension;
        String uploadUrl = supabaseUrl + "/storage/v1/object/" + bucket + "/" + objectPath;

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessException("No se pudo leer el archivo de imagen.");
        }

        try {
            restClient.post()
                    .uri(uploadUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + serviceRoleKey)
                    .header("apikey", serviceRoleKey)
                    .header("x-upsert", "true")
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(bytes)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            throw new BusinessException(
                    "Error al subir la imagen a Supabase Storage. Verificá que exista el bucket público '"
                            + bucket + "' y que la service_role key sea válida."
            );
        }

        return supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + objectPath;
    }
}

# La Birroteca — Documentación de Arquitectura

Sistema e-commerce (solo retiro en el local + confirmación por WhatsApp) y gestión interna (POS mostrador, stock unificado y máquina de estados de pedidos) para un comercio de bebidas en Argentina.

## 1. Stack Tecnológico

- **Backend:** Java 21 LTS, Spring Boot 3.4, Spring Web, Spring Data JPA, Spring Security (JWT stateless), Jakarta Validation, Spring Cache + Caffeine, Lombok, Maven.
- **Base de Datos:** PostgreSQL en Supabase (`sa-east-1` - São Paulo) a través del Pooler con HikariCP acotado (`maximum-pool-size=5`, `prepareThreshold=0`).
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons.
- **Media:** Imágenes WebP servidas desde Supabase Storage con `loading="lazy"` y `decoding="async"`.

## 2. Decisiones de Rendimiento y Concurrencia

1. **Cero exposición de entidades JPA:** Todos los controladores reciben y devuelven `record` DTOs inmutables.
2. **Prevención estricta de N+1 y paginación en memoria:**
   - `spring.jpa.open-in-view=false` desactiva el antipatrón OSIV.
   - Los listados paginados ejecutan una estrategia en **2 pasos**: primero `Page<Long>` de IDs con `COUNT` y luego hidratación en lote mediante `JOIN FETCH`.
3. **Caché en memoria con Caffeine:** Categorías, catálogo paginado y detalle de producto se cachean (`@Cacheable`, TTL 10 min) y se invalidan automáticamente (`@CacheEvict(allEntries = true)`) cuando el admin edita catálogo/precios/stock o cuando se descuenta/repone stock por pedidos.
4. **Control de sobreventa en stock unificado:** Antes de descontar o reponer `producto.stock_unidades`, el servicio adquiere bloqueo pesimista (`@Lock(PESSIMISTIC_WRITE)`) ordenado por `id ASC` para prevenir condiciones de carrera y deadlocks.
5. **Cero tráfico innecesario desde el cliente:** El carrito persiste en `localStorage` y la búsqueda aplica debounce de 300 ms.

## 3. Modelo de Datos (DER)

```mermaid
erDiagram
    CATEGORIA ||--o{ PRODUCTO : agrupa
    PRODUCTO ||--o{ PRESENTACION : ofrece
    ADMIN ||--o{ PEDIDO : gestiona
    PEDIDO ||--|{ DETALLE_PEDIDO : contiene
    PRESENTACION ||--o{ DETALLE_PEDIDO : referencia

    CATEGORIA {
        bigint id PK
        varchar nombre UK
        varchar slug UK
        boolean activa
    }
    PRODUCTO {
        bigint id PK
        bigint categoria_id FK
        varchar nombre
        varchar marca
        int stock_unidades
        boolean es_retornable
        boolean activo
    }
    PRESENTACION {
        bigint id PK
        bigint producto_id FK
        varchar nombre
        int cantidad_unidades
        numeric precio_venta
        varchar sku UK
        boolean activo
    }
    ADMIN {
        bigint id PK
        varchar nombre
        varchar email UK
        varchar password_hash
        boolean activo
    }
    PEDIDO {
        bigint id PK
        varchar codigo_orden UK
        bigint admin_id FK
        varchar origen
        varchar cliente_nombre
        varchar cliente_telefono
        varchar metodo_pago
        varchar estado
        numeric total
        timestamptz creado_en
    }
    DETALLE_PEDIDO {
        bigint id PK
        bigint pedido_id FK
        bigint presentacion_id FK
        int cantidad
        numeric precio_unitario_historico
        numeric subtotal
    }
```

## 4. Flujo de Estados de Pedidos (`WEB_WSP` y `PRESENCIAL`)

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE_WSP : Checkout Web (sin descontar stock)
    [*] --> ENTREGADO : Venta Presencial POS (descuenta stock al crear)

    PENDIENTE_WSP --> CONFIRMADO : Admin confirma (@Transactional + descuenta stock)
    PENDIENTE_WSP --> CANCELADO : Admin cancela (sin tocar stock)

    CONFIRMADO --> EN_PREPARACION : Admin prepara
    CONFIRMADO --> CANCELADO : Admin cancela (repone stock)

    EN_PREPARACION --> LISTO_PARA_RETIRAR : Admin marca listo (habilita link WhatsApp)
    EN_PREPARACION --> CANCELADO : Admin cancela (repone stock)

    LISTO_PARA_RETIRAR --> ENTREGADO : Cliente retira en el local
    LISTO_PARA_RETIRAR --> CANCELADO : Admin cancela (repone stock)

    ENTREGADO --> [*]
    CANCELADO --> [*]
```

## 5. Puesta en Marcha Local

1. **Base de datos (Supabase):**
   - Ejecutar `backend/src/main/resources/db/schema.sql` en el SQL Editor de Supabase.
   - Opcional: ejecutar `backend/src/main/resources/db/seed.sql` para cargar categorías, bebidas y el usuario admin inicial (`admin@labirroteca.com`).
2. **Backend:**
   - Copiar `backend/.env.example` y definir las variables de entorno (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `WHATSAPP_BUSINESS_PHONE`).
   - Ejecutar la aplicación Spring Boot con Java 21 (`LaBirrotecaApplication`).
3. **Frontend:**
   - En `/frontend`: instalar dependencias (`npm install`) y levantar el servidor de desarrollo (`npm run dev`).
   - Tienda pública: `http://localhost:5173/`
   - Panel admin: `http://localhost:5173/admin`

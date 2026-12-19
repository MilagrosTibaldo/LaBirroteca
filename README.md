# La Birroteca — Casa de Bebidas

Aplicación web full-stack de **e-commerce (solo retiro en el local + confirmación por WhatsApp)** y **gestión interna** (pedidos con máquina de estados, venta rápida de mostrador POS y stock unificado) para un negocio local de bebidas en Argentina.

## Stack Tecnológico

- **Backend:** Java 21 LTS, Spring Boot 3.4, Spring Web, Spring Data JPA, Spring Security (JWT stateless), Jakarta Validation, Spring Cache + Caffeine, Lombok, Maven.
- **Base de Datos & Storage:** PostgreSQL en **Supabase** (`sa-east-1` - São Paulo) con HikariCP acotado (`maximum-pool-size=5`), Row Level Security (RLS) habilitado y subida de imágenes WebP a Supabase Storage.
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons.

## Características Destacadas

- **Rendimiento:** DTOs inmutables (Java Records), `open-in-view=false`, paginación en 2 pasos sin N+1 (`Page<Long>` + `JOIN FETCH`), caché en memoria con **Caffeine** e invalidación automática, búsqueda con debounce de 300 ms, carrito en `localStorage` (`0` llamadas al backend) e imágenes WebP optimizadas con `loading="lazy"`.
- **Stock unificado y concurrencia:** El stock real vive en `producto.stock_unidades` y cada presentación (`Unidad`, `Pack x2`, `Pack x6`, `Cajón x12`) descuenta sus unidades equivalentes con bloqueo pesimista (`PESSIMISTIC_WRITE`) ordenado por ID.
- **Dos canales integrados:**
  - `WEB_WSP`: acceso directo sin login, validación de precios desde BD, generación de código `BEB-XXXX` y link `wa.me` listo para enviar.
  - `PRESENCIAL` (POS): venta rápida de mostrador en estado `ENTREGADO` con descuento de stock inmediato.
- **Panel `/admin` protegido con JWT:** gestión de estados (`PENDIENTE_WSP → CONFIRMADO → EN_PREPARACION → LISTO_PARA_RETIRAR → ENTREGADO / CANCELADO`), botón de aviso por WhatsApp al cliente cuando está listo para retirar, y ABM completo de catálogo, precios, stock y fotos.

## Documentación Técnica

Ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) para el DER, máquina de estados Mermaid, decisiones técnicas y guía de puesta en marcha.

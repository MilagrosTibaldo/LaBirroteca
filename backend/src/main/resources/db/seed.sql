-- =============================================================================
-- La Birroteca - Datos iniciales de ejemplo (Seed para Supabase)
-- Ejecutar DESPUÉS de schema.sql
-- =============================================================================

-- 1. Administrador inicial
-- Email: admin@labirroteca.com
-- Contraseña de ejemplo para desarrollo local (CAMBIAR EN PRODUCCIÓN): Admin1234!
-- Hash BCrypt (cost 10) verificado con Spring Security para 'Admin1234!':
INSERT INTO admin (nombre, email, password_hash, activo)
VALUES (
    'Administrador Principal',
    'admin@labirroteca.com',
    '$2a$10$DeEGHO/ssY1iX1/TAqPmeuTL3.Z6oDiffdmKezLKkghbqXjLRoQM2',
    TRUE
)
ON CONFLICT (email) DO NOTHING;

-- 2. Categorías
INSERT INTO categoria (nombre, slug, activa) VALUES
    ('Cervezas', 'cervezas', TRUE),
    ('Fernet y Aperitivos', 'fernet-y-aperitivos', TRUE),
    ('Gaseosas', 'gaseosas', TRUE),
    ('Vinos y Espumantes', 'vinos-y-espumantes', TRUE),
    ('Aguas y Hielo', 'aguas-y-hielo', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 3. Productos con stock unificado en unidades sueltas
INSERT INTO producto (categoria_id, nombre, marca, descripcion, imagen_url, stock_unidades, es_retornable, activo)
VALUES
    (
        (SELECT id FROM categoria WHERE slug = 'cervezas'),
        'Quilmes Clásica Lata 473ml',
        'Quilmes',
        'Cerveza rubia lager argentina bien fría, lata 473 ml.',
        NULL,
        72,
        FALSE,
        TRUE
    ),
    (
        (SELECT id FROM categoria WHERE slug = 'cervezas'),
        'Stella Artois Botella 1L',
        'Stella Artois',
        'Lager belga premium en envase de vidrio retornable de 1 litro.',
        NULL,
        36,
        TRUE,
        TRUE
    ),
    (
        (SELECT id FROM categoria WHERE slug = 'fernet-y-aperitivos'),
        'Fernet Branca 750ml',
        'Branca',
        'Clásico fernet italiano de 750 ml.',
        NULL,
        24,
        FALSE,
        TRUE
    ),
    (
        (SELECT id FROM categoria WHERE slug = 'gaseosas'),
        'Coca-Cola Sabor Original 2.25L',
        'Coca-Cola',
        'Gaseosa sabor cola botella PET 2.25 litros.',
        NULL,
        40,
        FALSE,
        TRUE
    ),
    (
        (SELECT id FROM categoria WHERE slug = 'vinos-y-espumantes'),
        'Rutini Cabernet-Malbec 750ml',
        'Rutini',
        'Vino tinto mendocino corte Cabernet Sauvignon - Malbec.',
        NULL,
        18,
        FALSE,
        TRUE
    );

-- 4. Presentaciones (Unidad, Pack x6, Cajón x12)
INSERT INTO presentacion (producto_id, nombre, cantidad_unidades, precio_venta, sku, activo)
VALUES
    -- Quilmes Lata 473ml
    ((SELECT id FROM producto WHERE nombre = 'Quilmes Clásica Lata 473ml' LIMIT 1), 'Unidad', 1, 1800.00, 'QUI-473-U1', TRUE),
    ((SELECT id FROM producto WHERE nombre = 'Quilmes Clásica Lata 473ml' LIMIT 1), 'Pack x6', 6, 9900.00, 'QUI-473-P6', TRUE),
    ((SELECT id FROM producto WHERE nombre = 'Quilmes Clásica Lata 473ml' LIMIT 1), 'Pack x24', 24, 37500.00, 'QUI-473-P24', TRUE),

    -- Stella Artois 1L Retornable
    ((SELECT id FROM producto WHERE nombre = 'Stella Artois Botella 1L' LIMIT 1), 'Unidad', 1, 3500.00, 'STE-1L-U1', TRUE),
    ((SELECT id FROM producto WHERE nombre = 'Stella Artois Botella 1L' LIMIT 1), 'Cajón x12', 12, 39600.00, 'STE-1L-C12', TRUE),

    -- Fernet Branca 750ml
    ((SELECT id FROM producto WHERE nombre = 'Fernet Branca 750ml' LIMIT 1), 'Unidad', 1, 11500.00, 'FER-750-U1', TRUE),
    ((SELECT id FROM producto WHERE nombre = 'Fernet Branca 750ml' LIMIT 1), 'Caja x6', 6, 66000.00, 'FER-750-C6', TRUE),

    -- Coca-Cola 2.25L
    ((SELECT id FROM producto WHERE nombre = 'Coca-Cola Sabor Original 2.25L' LIMIT 1), 'Unidad', 1, 3200.00, 'COC-225-U1', TRUE),
    ((SELECT id FROM producto WHERE nombre = 'Coca-Cola Sabor Original 2.25L' LIMIT 1), 'Pack x8', 8, 24000.00, 'COC-225-P8', TRUE),

    -- Rutini
    ((SELECT id FROM producto WHERE nombre = 'Rutini Cabernet-Malbec 750ml' LIMIT 1), 'Unidad', 1, 18500.00, 'RUT-750-U1', TRUE)
ON CONFLICT (sku) DO NOTHING;

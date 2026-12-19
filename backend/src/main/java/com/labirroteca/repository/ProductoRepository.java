package com.labirroteca.repository;

import com.labirroteca.entity.Producto;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductoRepository extends JpaRepository<Producto, Long> {

    /**
     * Paso 1 de paginación sin N+1 ni paginación en memoria:
     * obtiene únicamente los IDs paginados del catálogo público.
     */
    @Query(
            value = """
                    SELECT p.id
                    FROM Producto p
                    JOIN p.categoria c
                    WHERE p.activo = true
                      AND c.activa = true
                      AND (:categoriaSlug = '' OR c.slug = :categoriaSlug)
                      AND (:marca = '' OR LOWER(p.marca) = LOWER(:marca))
                      AND (:busqueda = ''
                           OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.marca) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(p.id)
                    FROM Producto p
                    JOIN p.categoria c
                    WHERE p.activo = true
                      AND c.activa = true
                      AND (:categoriaSlug = '' OR c.slug = :categoriaSlug)
                      AND (:marca = '' OR LOWER(p.marca) = LOWER(:marca))
                      AND (:busqueda = ''
                           OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.marca) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """
    )
    Page<Long> findPublicProductIds(
            @Param("categoriaSlug") String categoriaSlug,
            @Param("marca") String marca,
            @Param("busqueda") String busqueda,
            Pageable pageable
    );

    /**
     * Paginación de IDs para el panel admin (incluye activos e inactivos).
     */
    @Query(
            value = """
                    SELECT p.id
                    FROM Producto p
                    JOIN p.categoria c
                    WHERE (:categoriaId IS NULL OR c.id = :categoriaId)
                      AND (:activo IS NULL OR p.activo = :activo)
                      AND (:busqueda = ''
                           OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.marca) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(p.id)
                    FROM Producto p
                    JOIN p.categoria c
                    WHERE (:categoriaId IS NULL OR c.id = :categoriaId)
                      AND (:activo IS NULL OR p.activo = :activo)
                      AND (:busqueda = ''
                           OR LOWER(p.nombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.marca) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """
    )
    Page<Long> findAdminProductIds(
            @Param("categoriaId") Long categoriaId,
            @Param("activo") Boolean activo,
            @Param("busqueda") String busqueda,
            Pageable pageable
    );

    /**
     * Paso 2 de paginación: hidrata categoría y presentaciones en una sola consulta SQL.
     */
    @Query("""
            SELECT DISTINCT p
            FROM Producto p
            JOIN FETCH p.categoria c
            LEFT JOIN FETCH p.presentaciones pr
            WHERE p.id IN :ids
            """)
    List<Producto> findAllWithCategoriaAndPresentacionesByIdIn(@Param("ids") Collection<Long> ids);

    @Query("""
            SELECT DISTINCT p
            FROM Producto p
            JOIN FETCH p.categoria c
            LEFT JOIN FETCH p.presentaciones pr
            WHERE p.id = :id
            """)
    Optional<Producto> findWithCategoriaAndPresentacionesById(@Param("id") Long id);

    /**
     * Bloqueo pesimista ordenado por ID para evitar deadlocks y sobreventa
     * durante confirmaciones concurrentes o ventas de mostrador.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Producto p WHERE p.id IN :ids ORDER BY p.id ASC")
    List<Producto> findAllByIdInForUpdate(@Param("ids") Collection<Long> ids);
}

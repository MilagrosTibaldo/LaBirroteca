package com.labirroteca.repository;

import com.labirroteca.entity.EstadoPedido;
import com.labirroteca.entity.OrigenPedido;
import com.labirroteca.entity.Pedido;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    @Query(value = "SELECT nextval('seq_codigo_orden')", nativeQuery = true)
    Long obtenerSiguienteNumeroOrden();

    @Query(
            value = """
                    SELECT p.id
                    FROM Pedido p
                    WHERE (:estado IS NULL OR p.estado = :estado)
                      AND (:origen IS NULL OR p.origen = :origen)
                      AND (:busqueda = ''
                           OR LOWER(p.codigoOrden) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.clienteNombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(COALESCE(p.clienteTelefono, '')) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """,
            countQuery = """
                    SELECT COUNT(p.id)
                    FROM Pedido p
                    WHERE (:estado IS NULL OR p.estado = :estado)
                      AND (:origen IS NULL OR p.origen = :origen)
                      AND (:busqueda = ''
                           OR LOWER(p.codigoOrden) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(p.clienteNombre) LIKE LOWER(CONCAT('%', :busqueda, '%'))
                           OR LOWER(COALESCE(p.clienteTelefono, '')) LIKE LOWER(CONCAT('%', :busqueda, '%')))
                    """
    )
    Page<Long> findPedidoIds(
            @Param("estado") EstadoPedido estado,
            @Param("origen") OrigenPedido origen,
            @Param("busqueda") String busqueda,
            Pageable pageable
    );

    @Query("""
            SELECT DISTINCT p
            FROM Pedido p
            LEFT JOIN FETCH p.admin a
            LEFT JOIN FETCH p.detalles d
            LEFT JOIN FETCH d.presentacion pr
            LEFT JOIN FETCH pr.producto prod
            WHERE p.id IN :ids
            """)
    List<Pedido> findAllWithDetallesByIdIn(@Param("ids") Collection<Long> ids);

    @Query("""
            SELECT DISTINCT p
            FROM Pedido p
            LEFT JOIN FETCH p.admin a
            LEFT JOIN FETCH p.detalles d
            LEFT JOIN FETCH d.presentacion pr
            LEFT JOIN FETCH pr.producto prod
            WHERE p.id = :id
            """)
    Optional<Pedido> findWithDetallesById(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT p
            FROM Pedido p
            LEFT JOIN FETCH p.admin a
            LEFT JOIN FETCH p.detalles d
            LEFT JOIN FETCH d.presentacion pr
            LEFT JOIN FETCH pr.producto prod
            WHERE p.codigoOrden = :codigoOrden
            """)
    Optional<Pedido> findWithDetallesByCodigoOrden(@Param("codigoOrden") String codigoOrden);
}

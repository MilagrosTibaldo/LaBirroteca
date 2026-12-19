package com.labirroteca.repository;

import com.labirroteca.entity.Presentacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PresentacionRepository extends JpaRepository<Presentacion, Long> {

    @Query("""
            SELECT pr
            FROM Presentacion pr
            JOIN FETCH pr.producto p
            WHERE pr.id IN :ids
            """)
    List<Presentacion> findAllWithProductoByIdIn(@Param("ids") Collection<Long> ids);

    @Query("""
            SELECT pr
            FROM Presentacion pr
            JOIN FETCH pr.producto p
            WHERE pr.id = :id
            """)
    Optional<Presentacion> findWithProductoById(@Param("id") Long id);

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
            SELECT CASE WHEN COUNT(d) > 0 THEN true ELSE false END
            FROM DetallePedido d
            WHERE d.presentacion.producto.id = :productoId
            """)
    boolean existsEnPedidosByProductoId(@Param("productoId") Long productoId);

    @Query("""
            SELECT CASE WHEN COUNT(d) > 0 THEN true ELSE false END
            FROM DetallePedido d
            WHERE d.presentacion.id = :presentacionId
            """)
    boolean existsEnPedidosByPresentacionId(@Param("presentacionId") Long presentacionId);

    void deleteByProductoId(Long productoId);
}

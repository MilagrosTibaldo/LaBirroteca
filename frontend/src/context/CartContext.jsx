import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CART_STORAGE_KEY = 'lb_cart_v1';

const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignorar si el almacenamiento del navegador está lleno o restringido
    }
  }, [items]);

  const addItem = (producto, presentacion, cantidad = 1) => {
    if (!presentacion || cantidad <= 0) return;

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.presentacionId === presentacion.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          cantidad: updated[idx].cantidad + cantidad,
          precioUnitario: Number(presentacion.precioVenta),
        };
        return updated;
      }

      return [
        ...prev,
        {
          presentacionId: presentacion.id,
          productoId: producto.id,
          productoNombre: producto.nombre,
          marca: producto.marca,
          imagenUrl: producto.imagenUrl || '',
          presentacionNombre: presentacion.nombre,
          cantidadUnidades: presentacion.cantidadUnidades,
          precioUnitario: Number(presentacion.precioVenta),
          cantidad,
        },
      ];
    });
  };

  const updateQuantity = (presentacionId, nuevaCantidad) => {
    if (nuevaCantidad <= 0) {
      removeItem(presentacionId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.presentacionId === presentacionId
          ? { ...item, cantidad: nuevaCantidad }
          : item
      )
    );
  };

  const removeItem = (presentacionId) => {
    setItems((prev) => prev.filter((item) => item.presentacionId !== presentacionId));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const totalItems = items.reduce((acc, item) => acc + item.cantidad, 0);
    const totalEstimado = items.reduce(
      (acc, item) => acc + item.precioUnitario * item.cantidad,
      0
    );
    return { totalItems, totalEstimado };
  }, [items]);

  const value = {
    items,
    totalItems: summary.totalItems,
    totalEstimado: summary.totalEstimado,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe utilizarse dentro de CartProvider');
  }
  return ctx;
}

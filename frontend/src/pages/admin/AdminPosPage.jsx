import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Beer,
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatArs } from '../../utils/format';

export default function AdminPosPage() {
  const [categorias, setCategorias] = useState([]);
  const [selectedCategoriaId, setSelectedCategoriaId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ticket, setTicket] = useState([]);
  const [clienteNombre, setClienteNombre] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ultimaVenta, setUltimaVenta] = useState(null);

  useEffect(() => {
    adminApi
      .listarCategorias()
      .then((cats) => setCategorias((cats || []).filter((c) => c.activa)))
      .catch(() => {});
  }, []);

  const loadProductos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listarProductos({
        categoriaId: selectedCategoriaId,
        activo: true,
        q: debouncedSearch,
        page: 0,
        size: 30,
      });
      setProductos(res.content || []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategoriaId, debouncedSearch]);

  useEffect(() => {
    loadProductos();
  }, [loadProductos]);

  const addToTicket = (producto, presentacion) => {
    setUltimaVenta(null);
    setError('');
    setTicket((prev) => {
      const idx = prev.findIndex((i) => i.presentacionId === presentacion.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cantidad: copy[idx].cantidad + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          presentacionId: presentacion.id,
          productoNombre: producto.nombre,
          presentacionNombre: presentacion.nombre,
          precioVenta: Number(presentacion.precioVenta),
          cantidad: 1,
        },
      ];
    });
  };

  const updateQty = (presentacionId, qty) => {
    if (qty <= 0) {
      setTicket((prev) => prev.filter((i) => i.presentacionId !== presentacionId));
      return;
    }
    setTicket((prev) =>
      prev.map((i) => (i.presentacionId === presentacionId ? { ...i, cantidad: qty } : i))
    );
  };

  const total = useMemo(
    () => ticket.reduce((acc, i) => acc + i.precioVenta * i.cantidad, 0),
    [ticket]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (ticket.length === 0) return;

    setSubmitting(true);
    setError('');
    try {
      const venta = await adminApi.crearVentaPresencial({
        clienteNombre: clienteNombre.trim() || null,
        clienteTelefono: null,
        metodoPago,
        items: ticket.map((i) => ({
          presentacionId: i.presentacionId,
          cantidad: i.cantidad,
        })),
      });

      setUltimaVenta(venta);
      setTicket([]);
      setClienteNombre('');
      setMetodoPago('EFECTIVO');
      await loadProductos(); // Refrescar stock actualizado
    } catch (err) {
      setError(err.message || 'Error al registrar la venta presencial.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Catálogo rápido */}
      <section className="space-y-4 lg:col-span-7 xl:col-span-8">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            Venta Rápida de Mostrador (POS)
          </h1>
          <p className="text-sm text-stone-500">
            Se guarda directamente como <strong>ENTREGADO</strong> y descuenta stock en el acto.
          </p>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar bebida o marca..."
              className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoriaId('')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedCategoriaId === ''
                  ? 'bg-stone-900 text-amber-400'
                  : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'
              }`}
            >
              Todas
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoriaId(String(cat.id))}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  selectedCategoriaId === String(cat.id)
                    ? 'bg-stone-900 text-amber-400'
                    : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'
                }`}
              >
                {cat.nombre}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {productos.map((prod) => (
              <div
                key={prod.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                      {prod.imagenUrl ? (
                        <img
                          src={prod.imagenUrl}
                          alt={prod.nombre}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-400">
                          <Beer className="h-5 w-5 stroke-[1.5]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase text-amber-700">
                        {prod.marca}
                      </p>
                      <h3 className="truncate text-sm font-bold text-stone-900">
                        {prod.nombre}
                      </h3>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      prod.stockUnidades > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    Stock: {prod.stockUnidades} u.
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(prod.presentaciones || [])
                    .filter((pr) => pr.activo)
                    .map((pres) => (
                      <button
                        key={pres.id}
                        type="button"
                        disabled={!pres.hayStock}
                        onClick={() => addToTicket(prod, pres)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:border-amber-500 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3 text-amber-600" />
                        <span>{pres.nombre}</span>
                        <span className="font-bold text-stone-950">
                          {formatArs(pres.precioVenta)}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ticket de venta */}
      <aside className="lg:col-span-5 xl:col-span-4">
        <form
          onSubmit={handleSubmit}
          className="sticky top-20 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
            <ShoppingCart className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-extrabold text-stone-900">Ticket Mostrador</h2>
          </div>

          {ultimaVenta && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">
                  Venta {ultimaVenta.codigoOrden} registrada
                </p>
                <p>Total cobrado: {formatArs(ultimaVenta.total)}</p>
              </div>
            </div>
          )}

          <div className="mt-3 max-h-64 overflow-y-auto">
            {ticket.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-400">
                Tocá una presentación para sumarla al ticket.
              </p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {ticket.map((item) => (
                  <li
                    key={item.presentacionId}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-stone-900">
                        {item.productoNombre}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {item.presentacionNombre} · {formatArs(item.precioVenta)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.presentacionId, item.cantidad - 1)}
                        className="rounded border border-stone-200 p-1 hover:bg-stone-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.presentacionId, item.cantidad + 1)}
                        className="rounded border border-stone-200 p-1 hover:bg-stone-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQty(item.presentacionId, 0)}
                        className="ml-1 p-1 text-stone-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 space-y-3 border-t border-stone-200 pt-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Cliente (opcional)
              </label>
              <input
                type="text"
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                placeholder="Consumidor Final"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Medio de pago
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['EFECTIVO', 'TRANSFERENCIA'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetodoPago(m)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      metodoPago === m
                        ? 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600'
                        : 'border-stone-300 text-stone-600'
                    }`}
                  >
                    {m === 'EFECTIVO' ? 'Efectivo' : 'Transferencia'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-semibold text-stone-600">Total</span>
              <span className="text-2xl font-extrabold text-stone-900">
                {formatArs(total)}
              </span>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || ticket.length === 0}
              className="w-full rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-amber-400 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Registrando venta...' : 'Cobrar y descontar stock'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

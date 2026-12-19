import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { publicApi } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatArs } from '../utils/format';

export default function CartDrawer({ open, onClose }) {
  const { items, totalEstimado, updateQuantity, removeItem, clearCart } = useCart();

  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pedidoCreado, setPedidoCreado] = useState(null);

  if (!open) return null;

  const handleClose = () => {
    setError('');
    if (pedidoCreado) {
      setPedidoCreado(null);
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (items.length === 0) return;
    if (!clienteNombre.trim() || !clienteTelefono.trim()) {
      setError('Completá tu nombre y teléfono de WhatsApp para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clienteNombre: clienteNombre.trim(),
        clienteTelefono: clienteTelefono.trim(),
        metodoPago,
        items: items.map((i) => ({
          presentacionId: i.presentacionId,
          cantidad: i.cantidad,
        })),
      };

      const respuesta = await publicApi.crearPedidoWeb(payload);
      setPedidoCreado(respuesta);
      clearCart();
      setClienteNombre('');
      setClienteTelefono('');
      setMetodoPago('EFECTIVO');
    } catch (err) {
      setError(err.message || 'No se pudo registrar el pedido. Intentá nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
        onClick={handleClose}
      />

      {/* Drawer */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-bold text-stone-900">Tu pedido</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
            aria-label="Cerrar carrito"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Estado post-checkout exitoso */}
        {pedidoCreado ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-stone-900">
              ¡Pedido registrado!
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              Tu código de orden es{' '}
              <span className="rounded bg-amber-100 px-2 py-0.5 font-mono font-bold text-amber-900">
                {pedidoCreado.codigoOrden}
              </span>
            </p>
            <p className="mt-2 text-2xl font-extrabold text-stone-900">
              {formatArs(pedidoCreado.total)}
            </p>
            <p className="mt-3 max-w-xs text-xs text-stone-500">
              Enviá el mensaje por WhatsApp para que confirmemos el stock y
              preparemos tu pedido para retirar por el local.
            </p>

            <a
              href={pedidoCreado.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Enviar pedido por WhatsApp
              <ExternalLink className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={handleClose}
              className="mt-3 text-sm font-medium text-stone-500 hover:text-stone-800"
            >
              Volver al catálogo
            </button>
          </div>
        ) : (
          <>
            {/* Aviso retiro */}
            <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50 px-5 py-2.5 text-xs font-medium text-amber-900">
              <Store className="h-4 w-4 shrink-0 text-amber-700" />
              <span>Retiro en J. P. Lopez 2709 - Santa Fe</span>
            </div>

            {/* Lista de ítems */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-stone-400">
                  <ShoppingBag className="h-12 w-12 stroke-[1.25]" />
                  <p className="mt-3 text-sm font-medium text-stone-600">
                    Tu carrito está vacío
                  </p>
                  <p className="mt-1 text-xs">
                    Elegí tus bebidas y presentaciones del catálogo.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {items.map((item) => (
                    <li key={item.presentacionId} className="flex gap-3 py-3">
                      <div className="flex-1">
                        <p className="text-sm font-bold text-stone-900">
                          {item.productoNombre}
                        </p>
                        <p className="text-xs text-stone-500">
                          {item.presentacionNombre} · {formatArs(item.precioUnitario)} c/u
                        </p>

                        <div className="mt-2 flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg border border-stone-200">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.presentacionId, item.cantidad - 1)
                              }
                              className="p-1.5 text-stone-600 hover:bg-stone-100"
                              aria-label="Restar unidad"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-bold text-stone-900">
                              {item.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.presentacionId, item.cantidad + 1)
                              }
                              className="p-1.5 text-stone-600 hover:bg-stone-100"
                              aria-label="Sumar unidad"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.presentacionId)}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Quitar ítem"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold text-stone-900">
                          {formatArs(item.precioUnitario * item.cantidad)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Formulario Checkout WhatsApp */}
            {items.length > 0 && (
              <form
                onSubmit={handleSubmit}
                className="border-t border-stone-200 bg-stone-50 px-5 py-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-stone-600">
                    Total estimado
                  </span>
                  <span className="text-xl font-extrabold text-stone-900">
                    {formatArs(totalEstimado)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Tu nombre *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      placeholder="Ej. Lucas Gómez"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Teléfono WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={30}
                      value={clienteTelefono}
                      onChange={(e) => setClienteTelefono(e.target.value)}
                      placeholder="Ej. 11 5555-1234"
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-700">
                      Medio de pago al retirar *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['EFECTIVO', 'TRANSFERENCIA'].map((metodo) => (
                        <button
                          key={metodo}
                          type="button"
                          onClick={() => setMetodoPago(metodo)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            metodoPago === metodo
                              ? 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600'
                              : 'border-stone-300 bg-white text-stone-600 hover:border-stone-400'
                          }`}
                        >
                          {metodo === 'EFECTIVO' ? 'Efectivo' : 'Transferencia'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {error && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 w-full rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-amber-400 shadow-sm transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Generando pedido...' : 'Confirmar y pedir por WhatsApp'}
                </button>
              </form>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

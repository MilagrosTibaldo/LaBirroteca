import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  PackageCheck,
  RefreshCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatArs, formatDateTime } from '../../utils/format';

const ESTADOS = [
  { value: '', label: 'Todos los estados' },
  { value: 'PENDIENTE_WSP', label: 'Pendiente WhatsApp' },
  { value: 'CONFIRMADO', label: 'Confirmado' },
  { value: 'EN_PREPARACION', label: 'En preparación' },
  { value: 'LISTO_PARA_RETIRAR', label: 'Listo para retirar' },
  { value: 'ENTREGADO', label: 'Entregado' },
  { value: 'CANCELADO', label: 'Cancelado' },
];

const ESTADO_BADGE = {
  PENDIENTE_WSP: 'bg-amber-100 text-amber-900 border-amber-300',
  CONFIRMADO: 'bg-sky-100 text-sky-900 border-sky-300',
  EN_PREPARACION: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  LISTO_PARA_RETIRAR: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  ENTREGADO: 'bg-stone-200 text-stone-800 border-stone-300',
  CANCELADO: 'bg-red-100 text-red-800 border-red-300',
};

export default function AdminOrdersPage() {
  const [estado, setEstado] = useState('');
  const [origen, setOrigen] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [page, setPage] = useState(0);
  const [data, setData] = useState({
    content: [],
    totalPages: 0,
    totalElements: 0,
    first: true,
    last: true,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listarPedidos({
        estado,
        origen,
        q: debouncedSearch,
        page,
        size: 15,
      });
      setData(res);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al cargar pedidos.' });
    } finally {
      setLoading(false);
    }
  }, [estado, origen, debouncedSearch, page]);

  useEffect(() => {
    setPage(0);
  }, [estado, origen, debouncedSearch]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const runTransition = async (pedidoId, actionFn, successMsg) => {
    setBusyId(pedidoId);
    setFeedback({ type: '', text: '' });
    try {
      const updated = await actionFn(pedidoId);
      setData((prev) => ({
        ...prev,
        content: prev.content.map((p) => (p.id === updated.id ? updated : p)),
      }));
      setFeedback({ type: 'ok', text: successMsg });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'No se pudo actualizar el estado del pedido.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Gestión de Pedidos</h1>
          <p className="text-sm text-stone-500">
            Confirmá pedidos web para descontar stock y notificá por WhatsApp cuando estén listos.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
        >
          <RefreshCcw className="h-3.5 w-3.5" />
          Actualizar
        </button>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Código, cliente o teléfono..."
            className="w-full rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>

        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
        >
          {ESTADOS.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>

        <select
          value={origen}
          onChange={(e) => setOrigen(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
        >
          <option value="">Todos los canales</option>
          <option value="WEB_WSP">Web (WhatsApp)</option>
          <option value="PRESENCIAL">Presencial (Mostrador)</option>
        </select>
      </div>

      {feedback.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Listado */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : data.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center text-sm text-stone-500">
          No hay pedidos que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-3">
          {data.content.map((pedido) => {
            const isBusy = busyId === pedido.id;
            return (
              <article
                key={pedido.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-stone-900">
                        {pedido.codigoOrden}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          ESTADO_BADGE[pedido.estado] || 'bg-stone-100 text-stone-800'
                        }`}
                      >
                        {pedido.estado.replaceAll('_', ' ')}
                      </span>
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                        {pedido.origen === 'WEB_WSP' ? 'Web WhatsApp' : 'Mostrador'}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {pedido.metodoPago}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-stone-800">
                      {pedido.clienteNombre}
                      {pedido.clienteTelefono && (
                        <span className="ml-2 font-normal text-stone-500">
                          · Tel: {pedido.clienteTelefono}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-stone-400">
                      {formatDateTime(pedido.creadoEn)}
                      {pedido.adminNombre && ` · Atendido por ${pedido.adminNombre}`}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-extrabold text-stone-900">
                      {formatArs(pedido.total)}
                    </p>
                  </div>
                </div>

                {/* Detalle de ítems */}
                <ul className="mt-3 divide-y divide-stone-100 rounded-xl bg-stone-50 px-3 py-1.5 text-xs">
                  {pedido.detalles.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 py-1.5"
                    >
                      <span className="text-stone-700">
                        <strong>{d.cantidad}x</strong> {d.productoNombre} ({d.presentacionNombre})
                      </span>
                      <span className="font-semibold text-stone-900">
                        {formatArs(d.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Acciones de transición */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {pedido.estado === 'PENDIENTE_WSP' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTransition(
                          pedido.id,
                          adminApi.confirmarPedido,
                          `Pedido ${pedido.codigoOrden} confirmado y stock descontado.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirmar (descontar stock)
                    </button>
                  )}

                  {pedido.estado === 'CONFIRMADO' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTransition(
                          pedido.id,
                          adminApi.marcarEnPreparacion,
                          `Pedido ${pedido.codigoOrden} pasado a EN PREPARACIÓN.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Marcar en preparación
                    </button>
                  )}

                  {pedido.estado === 'EN_PREPARACION' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTransition(
                          pedido.id,
                          adminApi.marcarListoParaRetirar,
                          `Pedido ${pedido.codigoOrden} LISTO PARA RETIRAR. Ya podés avisar al cliente por WhatsApp.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <PackageCheck className="h-4 w-4" />
                      Listo para retirar
                    </button>
                  )}

                  {pedido.estado === 'LISTO_PARA_RETIRAR' && (
                    <>
                      {pedido.whatsappListoUrl && (
                        <a
                          href={pedido.whatsappListoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Avisar por WhatsApp
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runTransition(
                            pedido.id,
                            adminApi.marcarEntregado,
                            `Pedido ${pedido.codigoOrden} marcado como ENTREGADO.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-amber-400 hover:bg-stone-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Marcar Entregado
                      </button>
                    </>
                  )}

                  {pedido.estado !== 'ENTREGADO' && pedido.estado !== 'CANCELADO' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runTransition(
                          pedido.id,
                          adminApi.cancelarPedido,
                          `Pedido ${pedido.codigoOrden} cancelado.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancelar
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Paginación */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={data.first}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
          <span className="text-xs font-medium text-stone-600">
            Página {page + 1} de {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 disabled:opacity-40"
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

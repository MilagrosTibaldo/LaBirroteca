import { useState } from 'react';
import { Beer, Check, Plus, RefreshCw } from 'lucide-react';
import { formatArs } from '../utils/format';

export default function ProductCard({ producto, onAddToCart }) {
  const presentaciones = producto.presentaciones || [];
  const defaultPres =
    presentaciones.find((p) => p.hayStock) || presentaciones[0] || null;

  const [selectedId, setSelectedId] = useState(defaultPres?.id ?? null);
  const [justAdded, setJustAdded] = useState(false);

  const selected =
    presentaciones.find((p) => p.id === selectedId) || defaultPres;

  const handleAdd = () => {
    if (!selected || !selected.hayStock) return;
    onAddToCart(producto, selected, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1100);
  };

  const sinStockTotal = producto.stockUnidades <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:border-amber-300 hover:shadow-md">
      {/* Imagen WebP con lazy loading sin recortes */}
      <div className="relative h-56 w-full overflow-hidden border-b border-stone-100 bg-white">
        {producto.imagenUrl ? (
          <img
            src={producto.imagenUrl}
            alt={`${producto.nombre} - ${producto.marca}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-stone-400">
            <Beer className="h-12 w-12 stroke-[1.5]" />
            <span className="text-xs font-medium uppercase tracking-wider">
              {producto.marca}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-stone-900/85 px-2.5 py-0.5 text-xs font-medium text-amber-300 backdrop-blur-sm">
            {producto.categoriaNombre}
          </span>
          {producto.esRetornable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
              <RefreshCw className="h-3 w-3" />
              Retornable
            </span>
          )}
        </div>

        {sinStockTotal && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-900/55 backdrop-blur-[1px]">
            <span className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              Sin stock
            </span>
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
          {producto.marca}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-base font-bold text-stone-900">
          {producto.nombre}
        </h3>
        {producto.descripcion && (
          <p className="mt-1 line-clamp-2 text-xs text-stone-500">
            {producto.descripcion}
          </p>
        )}

        {/* Selector de presentaciones */}
        {presentaciones.length > 0 ? (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1.5">
              {presentaciones.map((pres) => {
                const isSelected = selected?.id === pres.id;
                const disabled = !pres.hayStock;
                return (
                  <button
                    key={pres.id}
                    type="button"
                    onClick={() => setSelectedId(pres.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600'
                        : disabled
                          ? 'border-stone-200 bg-stone-50 text-stone-400 line-through'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-amber-400'
                    }`}
                  >
                    {pres.nombre}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs italic text-stone-400">
            Sin presentaciones activas
          </p>
        )}

        {/* Precio y botón agregar */}
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            {selected ? (
              <>
                <p className="text-xl font-extrabold text-stone-900">
                  {formatArs(selected.precioVenta)}
                </p>
                {!selected.hayStock && (
                  <p className="text-[11px] text-red-600">
                    Sin stock para esta presentación
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm font-medium text-stone-400">No disponible</p>
            )}
          </div>

          <button
            type="button"
            disabled={!selected || !selected.hayStock}
            onClick={handleAdd}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
              !selected || !selected.hayStock
                ? 'cursor-not-allowed bg-stone-100 text-stone-400'
                : justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-900 text-amber-400 hover:bg-stone-800 active:scale-95'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Agregado
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Agregar
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

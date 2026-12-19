import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Beer,
  ChevronLeft,
  ChevronRight,
  Lock,
  Search,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { publicApi } from '../../api/client';
import CartDrawer from '../../components/CartDrawer';
import ProductCard from '../../components/ProductCard';
import { useCart } from '../../context/CartContext';
import { useDebounce } from '../../hooks/useDebounce';

export default function StorePage() {
  const { totalItems, addItem } = useCart();

  const [categorias, setCategorias] = useState([]);
  const [selectedCategoria, setSelectedCategoria] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [page, setPage] = useState(0);
  const [pageData, setPageData] = useState({
    content: [],
    totalPages: 0,
    totalElements: 0,
    first: true,
    last: true,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  // Cargar categorías activas una vez
  useEffect(() => {
    publicApi
      .listarCategorias()
      .then(setCategorias)
      .catch(() => {
        // Si falla categorías, igual se intenta cargar el catálogo
      });
  }, []);

  // Reiniciar a página 0 al cambiar búsqueda o categoría
  useEffect(() => {
    setPage(0);
  }, [selectedCategoria, debouncedSearch]);

  // Cargar productos paginados
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    publicApi
      .listarProductos({
        categoria: selectedCategoria,
        q: debouncedSearch,
        page,
        size: 12,
      })
      .then((data) => {
        if (!cancelled) {
          setPageData(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'No se pudo cargar el catálogo.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategoria, debouncedSearch, page]);

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-amber-400/80 shadow-sm">
              <img
                src="/logo-birroteca.jpg"
                alt="La Birroteca - Casa de Bebidas"
                className="h-full w-full scale-[1.32] object-cover"
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight tracking-tight">
                La Birroteca
              </h1>
              <p className="flex items-center gap-1 text-[11px] font-medium text-amber-400">
                <Store className="h-3 w-3" />
                Solo retiro en el local
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-700 px-3 py-2 text-xs font-medium text-stone-300 transition hover:border-stone-500 hover:text-white sm:inline-flex"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-bold text-stone-950 shadow-sm transition hover:bg-amber-400 active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Carrito</span>
              {totalItems > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-950 px-1.5 text-xs font-extrabold text-amber-400">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero compacto + Buscador */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                Catálogo de Bebidas
              </h2>
              <p className="mt-0.5 text-sm text-stone-500">
                Armá tu pedido, enviánoslo por WhatsApp y retirá por el local.
              </p>
            </div>

            <div className="relative w-full md:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar por bebida o marca..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-900 transition focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>
          </div>

          {/* Filtro por categorías */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoria('')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedCategoria === ''
                  ? 'bg-stone-900 text-amber-400'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Todas
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoria(cat.slug)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  selectedCategoria === cat.slug
                    ? 'bg-stone-900 text-amber-400'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {cat.nombre}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grilla de productos */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        ) : pageData.content.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white py-16 text-center">
            <Beer className="h-12 w-12 text-stone-300" />
            <p className="mt-3 text-base font-bold text-stone-700">
              No encontramos bebidas con ese filtro
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Probá limpiando la búsqueda o seleccionando otra categoría.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {pageData.content.map((producto) => (
                <ProductCard
                  key={producto.id}
                  producto={producto}
                  onAddToCart={addItem}
                />
              ))}
            </div>

            {/* Paginación */}
            {pageData.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={pageData.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Anterior
                </button>
                <span className="text-sm font-medium text-stone-600">
                  Página <strong className="text-stone-900">{page + 1}</strong> de{' '}
                  <strong className="text-stone-900">{pageData.totalPages}</strong>
                </span>
                <button
                  type="button"
                  disabled={pageData.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}

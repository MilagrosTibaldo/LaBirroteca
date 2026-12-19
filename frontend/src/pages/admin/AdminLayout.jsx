import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import {
  Beer,
  ClipboardList,
  LogOut,
  Package,
  Store,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList },
  { to: '/admin/pos', label: 'Venta Mostrador', icon: ShoppingCart },
  { to: '/admin/catalogo', label: 'Catálogo y Stock', icon: Package },
];

export default function AdminLayout() {
  const { admin, loading, isAuthenticated, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 text-sm font-medium text-stone-500">
        Verificando sesión...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-amber-400/80">
              <img
                src="/logo-birroteca.jpg"
                alt="La Birroteca - Casa de Bebidas"
                className="h-full w-full scale-[1.32] object-cover"
              />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight">La Birroteca</p>
              <p className="text-[11px] text-stone-400">Panel de Gestión · {admin?.nombre}</p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 px-3 py-2 text-xs font-semibold text-stone-300 hover:border-stone-500 hover:text-white"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Tienda</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-800 px-3 py-2 text-xs font-semibold text-stone-300 hover:bg-red-900/60 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import AdminCatalogPage from './pages/admin/AdminCatalogPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminPosPage from './pages/admin/AdminPosPage';
import StorePage from './pages/store/StorePage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            {/* Tienda pública sin login */}
            <Route path="/" element={<StorePage />} />

            {/* Autenticación admin */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Panel administrativo protegido con JWT */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/catalogo" replace />} />
              <Route path="catalogo" element={<AdminCatalogPage />} />
              <Route path="pedidos" element={<AdminOrdersPage />} />
              <Route path="pos" element={<AdminPosPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

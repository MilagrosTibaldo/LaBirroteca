const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'lb_admin_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, validationErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.validationErrors = validationErrors;
  }
}

async function request(path, options = {}) {
  const { auth = false, headers = {}, body, ...rest } = options;

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body !== undefined && !(body instanceof FormData) ? JSON.stringify(body) : body,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const msg = data?.message || `Error HTTP ${response.status}`;
    throw new ApiError(msg, response.status, data?.validationErrors || null);
  }

  return data;
}

// -----------------------------------------------------------------------------
// Endpoints Públicos
// -----------------------------------------------------------------------------

export const publicApi = {
  listarCategorias: () => request('/api/catalogo/categorias'),

  listarProductos: ({ categoria = '', marca = '', q = '', page = 0, size = 12, sort = 'nombre,asc' } = {}) => {
    const params = new URLSearchParams();
    if (categoria) params.set('categoria', categoria);
    if (marca) params.set('marca', marca);
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('size', String(size));
    params.set('sort', sort);
    return request(`/api/catalogo/productos?${params.toString()}`);
  },

  obtenerProducto: (id) => request(`/api/catalogo/productos/${id}`),

  crearPedidoWeb: (payload) =>
    request('/api/pedidos/web', {
      method: 'POST',
      body: payload,
    }),
};

// -----------------------------------------------------------------------------
// Endpoints Admin (/api/admin/**)
// -----------------------------------------------------------------------------

export const adminApi = {
  login: (email, password) =>
    request('/api/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  me: () => request('/api/admin/auth/me', { auth: true }),

  // Categorías
  listarCategorias: () => request('/api/admin/categorias', { auth: true }),
  crearCategoria: (payload) => request('/api/admin/categorias', { method: 'POST', body: payload, auth: true }),
  actualizarCategoria: (id, payload) =>
    request(`/api/admin/categorias/${id}`, { method: 'PUT', body: payload, auth: true }),

  // Productos y Stock
  listarProductos: ({ categoriaId = '', activo = '', q = '', page = 0, size = 20 } = {}) => {
    const params = new URLSearchParams();
    if (categoriaId) params.set('categoriaId', String(categoriaId));
    if (activo !== '') params.set('activo', String(activo));
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('size', String(size));
    return request(`/api/admin/productos?${params.toString()}`, { auth: true });
  },
  crearProducto: (payload) => request('/api/admin/productos', { method: 'POST', body: payload, auth: true }),
  actualizarProducto: (id, payload) =>
    request(`/api/admin/productos/${id}`, { method: 'PUT', body: payload, auth: true }),
  actualizarStock: (id, stockUnidades) =>
    request(`/api/admin/productos/${id}/stock`, {
      method: 'PATCH',
      body: { stockUnidades },
      auth: true,
    }),
  eliminarProducto: (id) =>
    request(`/api/admin/productos/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Presentaciones
  crearPresentacion: (payload) =>
    request('/api/admin/presentaciones', { method: 'POST', body: payload, auth: true }),
  actualizarPresentacion: (id, payload) =>
    request(`/api/admin/presentaciones/${id}`, { method: 'PUT', body: payload, auth: true }),
  eliminarPresentacion: (id) =>
    request(`/api/admin/presentaciones/${id}`, { method: 'DELETE', auth: true }),

  // Media (Supabase Storage vía backend)
  subirImagen: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/api/admin/media/upload', {
      method: 'POST',
      body: formData,
      auth: true,
    });
  },

  // Pedidos & POS
  listarPedidos: ({ estado = '', origen = '', q = '', page = 0, size = 20 } = {}) => {
    const params = new URLSearchParams();
    if (estado) params.set('estado', estado);
    if (origen) params.set('origen', origen);
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('size', String(size));
    return request(`/api/admin/pedidos?${params.toString()}`, { auth: true });
  },
  crearVentaPresencial: (payload) =>
    request('/api/admin/pedidos/presencial', { method: 'POST', body: payload, auth: true }),
  confirmarPedido: (id) => request(`/api/admin/pedidos/${id}/confirmar`, { method: 'PATCH', auth: true }),
  marcarEnPreparacion: (id) =>
    request(`/api/admin/pedidos/${id}/en-preparacion`, { method: 'PATCH', auth: true }),
  marcarListoParaRetirar: (id) =>
    request(`/api/admin/pedidos/${id}/listo-para-retirar`, { method: 'PATCH', auth: true }),
  marcarEntregado: (id) => request(`/api/admin/pedidos/${id}/entregar`, { method: 'PATCH', auth: true }),
  cancelarPedido: (id) => request(`/api/admin/pedidos/${id}/cancelar`, { method: 'PATCH', auth: true }),
};

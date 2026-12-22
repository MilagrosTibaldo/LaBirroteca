import { useCallback, useEffect, useState } from 'react';
import {
  Beer,
  FolderPlus,
  ImagePlus,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';
import { formatArs } from '../../utils/format';
import { convertImageToWebp } from '../../utils/imageToWebp';

export default function AdminCatalogPage() {
  const [categorias, setCategorias] = useState([]);
  const [selectedCategoriaId, setSelectedCategoriaId] = useState('');
  const [productos, setProductos] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [stockDrafts, setStockDrafts] = useState({});

  // Gestionar categorías (crear y editar nombre / activa)
  const [showCatForm, setShowCatForm] = useState(false);
  const [catForm, setCatForm] = useState({ nombre: '', slug: '', activa: true });
  const [catDrafts, setCatDrafts] = useState({});

  // Crear producto (con presentaciones y precios iniciales)
  const [showProdForm, setShowProdForm] = useState(false);
  const [prodForm, setProdForm] = useState({
    categoriaId: '',
    nombre: '',
    marca: '',
    descripcion: '',
    imagenUrl: '',
    stockUnidades: 0,
    esRetornable: false,
    activo: true,
    presentaciones: [{ nombre: 'Unidad', cantidadUnidades: 1, precioVenta: '' }],
  });

  // Editar producto existente
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdForm, setEditProdForm] = useState({
    categoriaId: '',
    nombre: '',
    marca: '',
    descripcion: '',
    imagenUrl: '',
    stockUnidades: 0,
    esRetornable: false,
    activo: true,
  });

  // Crear presentación
  const [presProductId, setPresProductId] = useState(null);
  const [presForm, setPresForm] = useState({
    nombre: '',
    cantidadUnidades: 2,
    precioVenta: '',
    sku: '',
    activo: true,
  });

  // Editar presentación existente (precio, nombre, unidades, SKU, activo)
  const [editingPres, setEditingPres] = useState(null);
  const [editPresForm, setEditPresForm] = useState({
    productoId: null,
    nombre: '',
    cantidadUnidades: 1,
    precioVenta: '',
    sku: '',
    activo: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, prods] = await Promise.all([
        adminApi.listarCategorias(),
        adminApi.listarProductos({
          categoriaId: selectedCategoriaId,
          q: debouncedSearch,
          page: 0,
          size: 50,
        }),
      ]);
      setCategorias(cats);
      const nextCatDrafts = {};
      (cats || []).forEach((c) => {
        nextCatDrafts[c.id] = { nombre: c.nombre, activa: Boolean(c.activa) };
      });
      setCatDrafts(nextCatDrafts);
      const list = prods.content || [];
      setProductos(list);
      const drafts = {};
      list.forEach((p) => {
        drafts[p.id] = p.stockUnidades;
      });
      setStockDrafts(drafts);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al cargar catálogo.' });
    } finally {
      setLoading(false);
    }
  }, [selectedCategoriaId, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImageFileSelect = async (event, targetSetter) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    setFeedback({ type: '', text: '' });
    try {
      const webpFile = await convertImageToWebp(file);
      const { url } = await adminApi.subirImagen(webpFile);
      targetSetter((prev) => ({ ...prev, imagenUrl: url }));
      setFeedback({
        type: 'ok',
        text: 'Imagen convertida a WebP y subida a Supabase Storage.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'No se pudo subir la imagen.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveStock = async (productoId) => {
    const valor = Number(stockDrafts[productoId]);
    if (Number.isNaN(valor) || valor < 0) return;

    setFeedback({ type: '', text: '' });
    try {
      const updated = await adminApi.actualizarStock(productoId, valor);
      setProductos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setFeedback({
        type: 'ok',
        text: `Stock de "${updated.nombre}" actualizado a ${updated.stockUnidades} unidades (caché invalidada).`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo actualizar el stock.' });
    }
  };

  const handleCreateCategoria = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await adminApi.crearCategoria(catForm);
      setCatForm({ nombre: '', slug: '', activa: true });
      setFeedback({ type: 'ok', text: 'Categoría creada correctamente.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al crear categoría.' });
    }
  };

  const handleUpdateCategoria = async (catId) => {
    const draft = catDrafts[catId];
    if (!draft || !draft.nombre.trim()) return;
    setFeedback({ type: '', text: '' });
    try {
      await adminApi.actualizarCategoria(catId, {
        nombre: draft.nombre.trim(),
        slug: '',
        activa: draft.activa,
      });
      setFeedback({
        type: 'ok',
        text: `Categoría actualizada a "${draft.nombre.trim()}" (caché pública invalidada).`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al actualizar categoría.' });
    }
  };

  const updateNewProdPres = (index, field, value) => {
    setProdForm((f) => ({
      ...f,
      presentaciones: f.presentaciones.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addNewProdPresRow = () => {
    setProdForm((f) => ({
      ...f,
      presentaciones: [
        ...f.presentaciones,
        { nombre: '', cantidadUnidades: 2, precioVenta: '' },
      ],
    }));
  };

  const removeNewProdPresRow = (index) => {
    setProdForm((f) => ({
      ...f,
      presentaciones: f.presentaciones.filter((_, i) => i !== index),
    }));
  };

  const handleCreateProducto = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      const presentacionesValidas = (prodForm.presentaciones || [])
        .filter((pr) => pr.nombre.trim() !== '' && pr.precioVenta !== '')
        .map((pr) => ({
          nombre: pr.nombre.trim(),
          cantidadUnidades: Number(pr.cantidadUnidades),
          precioVenta: Number(pr.precioVenta),
          activo: true,
        }));

      await adminApi.crearProducto({
        ...prodForm,
        categoriaId: Number(prodForm.categoriaId),
        stockUnidades: Number(prodForm.stockUnidades),
        presentaciones: presentacionesValidas,
      });
      setProdForm({
        categoriaId: '',
        nombre: '',
        marca: '',
        descripcion: '',
        imagenUrl: '',
        stockUnidades: 0,
        esRetornable: false,
        activo: true,
        presentaciones: [{ nombre: 'Unidad', cantidadUnidades: 1, precioVenta: '' }],
      });
      setShowProdForm(false);
      setFeedback({ type: 'ok', text: 'Producto y presentaciones creados correctamente.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al crear producto.' });
    }
  };

  const startEditProducto = (prod) => {
    setEditingProdId(prod.id);
    setEditProdForm({
      categoriaId: String(prod.categoriaId),
      nombre: prod.nombre,
      marca: prod.marca,
      descripcion: prod.descripcion || '',
      imagenUrl: prod.imagenUrl || '',
      stockUnidades: prod.stockUnidades,
      esRetornable: Boolean(prod.esRetornable),
      activo: Boolean(prod.activo),
    });
  };

  const handleUpdateProducto = async (e) => {
    e.preventDefault();
    if (!editingProdId) return;
    setFeedback({ type: '', text: '' });
    try {
      await adminApi.actualizarProducto(editingProdId, {
        ...editProdForm,
        categoriaId: Number(editProdForm.categoriaId),
        stockUnidades: Number(editProdForm.stockUnidades),
      });
      setEditingProdId(null);
      setFeedback({
        type: 'ok',
        text: 'Producto actualizado correctamente (caché pública invalidada).',
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al actualizar producto.' });
    }
  };

  const handleDeleteProducto = async (prod) => {
    const ok = window.confirm(
      `¿Eliminar "${prod.nombre}"?\n\nSi nunca tuvo ventas se borrará definitivamente; si ya aparece en pedidos, se desactivará para conservar el historial.`
    );
    if (!ok) return;

    setFeedback({ type: '', text: '' });
    try {
      const res = await adminApi.eliminarProducto(prod.id);
      setFeedback({ type: 'ok', text: res?.mensaje || 'Producto eliminado.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo eliminar el producto.' });
    }
  };

  const handleCreatePresentacion = async (e) => {
    e.preventDefault();
    if (!presProductId) return;
    setFeedback({ type: '', text: '' });
    try {
      await adminApi.crearPresentacion({
        productoId: presProductId,
        nombre: presForm.nombre,
        cantidadUnidades: Number(presForm.cantidadUnidades),
        precioVenta: Number(presForm.precioVenta),
        sku: presForm.sku,
        activo: presForm.activo,
      });
      setPresProductId(null);
      setPresForm({
        nombre: '',
        cantidadUnidades: 2,
        precioVenta: '',
        sku: '',
        activo: true,
      });
      setFeedback({ type: 'ok', text: 'Presentación agregada correctamente.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al crear presentación.' });
    }
  };

  const startEditPresentacion = (productoId, pres) => {
    setPresProductId(null);
    setEditingPres({ id: pres.id, productoId });
    setEditPresForm({
      productoId,
      nombre: pres.nombre,
      cantidadUnidades: pres.cantidadUnidades,
      precioVenta: pres.precioVenta,
      sku: pres.sku,
      activo: Boolean(pres.activo),
    });
  };

  const handleUpdatePresentacion = async (e) => {
    e.preventDefault();
    if (!editingPres) return;
    setFeedback({ type: '', text: '' });
    try {
      await adminApi.actualizarPresentacion(editingPres.id, {
        productoId: editPresForm.productoId,
        nombre: editPresForm.nombre,
        cantidadUnidades: Number(editPresForm.cantidadUnidades),
        precioVenta: Number(editPresForm.precioVenta),
        sku: editPresForm.sku,
        activo: editPresForm.activo,
      });
      setEditingPres(null);
      setFeedback({
        type: 'ok',
        text: 'Precio y presentación actualizados (caché pública invalidada).',
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Error al actualizar presentación.' });
    }
  };

  const handleDeletePresentacion = async (pres) => {
    const ok = window.confirm(
      `¿Eliminar la presentación "${pres.nombre}"?\n\nSi nunca tuvo ventas se borrará definitivamente; si ya aparece en pedidos, se desactivará para conservar el historial.`
    );
    if (!ok) return;

    setFeedback({ type: '', text: '' });
    try {
      const res = await adminApi.eliminarPresentacion(pres.id);
      if (editingPres?.id === pres.id) {
        setEditingPres(null);
      }
      setFeedback({ type: 'ok', text: res?.mensaje || 'Presentación eliminada.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo eliminar la presentación.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Catálogo y Stock</h1>
          <p className="text-sm text-stone-500">
            Editá stock, productos y precios de cada presentación.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCatForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
          >
            <FolderPlus className="h-4 w-4" />
            Categorías
          </button>
          <button
            type="button"
            onClick={() => setShowProdForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-amber-400 hover:bg-stone-800"
          >
            <PackagePlus className="h-4 w-4" />
            Nuevo producto
          </button>
        </div>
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

      {/* Panel Gestionar Categorías (crear y renombrar) */}
      {showCatForm && (
        <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-stone-700">
              Gestionar categorías
            </h2>
            <button
              type="button"
              onClick={() => setShowCatForm(false)}
              className="rounded-lg p-1 text-stone-500 hover:bg-amber-100 hover:text-stone-800"
              aria-label="Cerrar panel de categorías"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            onSubmit={handleCreateCategoria}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              required
              placeholder="Nueva categoría (ej. Energizantes)"
              value={catForm.nombre}
              onChange={(e) => setCatForm((f) => ({ ...f, nombre: e.target.value }))}
              className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-amber-400 hover:bg-stone-800"
            >
              <Plus className="h-4 w-4" />
              Crear categoría
            </button>
          </form>

          {categorias.length > 0 && (
            <div className="divide-y divide-amber-200/70 rounded-xl border border-amber-200/80 bg-white">
              {categorias.map((cat) => {
                const draft = catDrafts[cat.id] || {
                  nombre: cat.nombre,
                  activa: Boolean(cat.activa),
                };
                return (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center gap-2 px-3 py-2"
                  >
                    <input
                      type="text"
                      value={draft.nombre}
                      onChange={(e) =>
                        setCatDrafts((prev) => ({
                          ...prev,
                          [cat.id]: { ...draft, nombre: e.target.value },
                        }))
                      }
                      className="min-w-[180px] flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-900"
                    />
                    <label className="flex items-center gap-1.5 text-xs text-stone-600">
                      <input
                        type="checkbox"
                        checked={draft.activa}
                        onChange={(e) =>
                          setCatDrafts((prev) => ({
                            ...prev,
                            [cat.id]: { ...draft, activa: e.target.checked },
                          }))
                        }
                      />
                      Activa
                    </label>
                    <button
                      type="button"
                      onClick={() => handleUpdateCategoria(cat.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Guardar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Form Nuevo Producto */}
      {showProdForm && (
        <form
          onSubmit={handleCreateProducto}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <select
            required
            value={prodForm.categoriaId}
            onChange={(e) => setProdForm((f) => ({ ...f, categoriaId: e.target.value }))}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Seleccionar categoría...</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            placeholder="Nombre (ej. Quilmes Clásica 1L)"
            value={prodForm.nombre}
            onChange={(e) => setProdForm((f) => ({ ...f, nombre: e.target.value }))}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
          />

          <input
            type="text"
            required
            placeholder="Marca (ej. Quilmes)"
            value={prodForm.marca}
            onChange={(e) => setProdForm((f) => ({ ...f, marca: e.target.value }))}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
          />

          <div className="flex items-center gap-2">
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-50">
              {uploadingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>{uploadingImage ? 'Subiendo...' : 'Subir foto'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingImage}
                onChange={(e) => handleImageFileSelect(e, setProdForm)}
                className="hidden"
              />
            </label>
            <input
              type="url"
              placeholder="o pegá URL WebP"
              value={prodForm.imagenUrl}
              onChange={(e) => setProdForm((f) => ({ ...f, imagenUrl: e.target.value }))}
              className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            />
            {prodForm.imagenUrl && (
              <img
                src={prodForm.imagenUrl}
                alt="Vista previa"
                className="h-9 w-9 shrink-0 rounded-lg border border-stone-200 object-cover"
              />
            )}
          </div>

          <input
            type="number"
            min={0}
            required
            placeholder="Stock en unidades sueltas"
            value={prodForm.stockUnidades}
            onChange={(e) => setProdForm((f) => ({ ...f, stockUnidades: e.target.value }))}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
          />

          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={prodForm.esRetornable}
              onChange={(e) => setProdForm((f) => ({ ...f, esRetornable: e.target.checked }))}
            />
            Envase retornable
          </label>

          <input
            type="text"
            placeholder="Descripción breve (opcional)"
            value={prodForm.descripcion}
            onChange={(e) => setProdForm((f) => ({ ...f, descripcion: e.target.value }))}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm sm:col-span-2 lg:col-span-3"
          />

          {/* Presentaciones y precios iniciales */}
          <div className="space-y-2 rounded-xl border border-amber-200 bg-white p-3 sm:col-span-2 lg:col-span-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-700">
                Presentaciones y precios
              </p>
              <button
                type="button"
                onClick={addNewProdPresRow}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-amber-500 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar otra presentación
              </button>
            </div>

            <div className="space-y-2">
              {prodForm.presentaciones.map((pr, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    required
                    placeholder="Ej. Unidad, Pack x6, Cajón x12"
                    value={pr.nombre}
                    onChange={(e) => updateNewProdPres(idx, 'nombre', e.target.value)}
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs sm:col-span-5"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Unidades"
                    value={pr.cantidadUnidades}
                    onChange={(e) =>
                      updateNewProdPres(idx, 'cantidadUnidades', e.target.value)
                    }
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs sm:col-span-3"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="Precio ARS"
                    value={pr.precioVenta}
                    onChange={(e) => updateNewProdPres(idx, 'precioVenta', e.target.value)}
                    className="rounded-lg border border-amber-400 px-2.5 py-1.5 text-xs font-bold sm:col-span-3"
                  />
                  <div className="flex items-center justify-end sm:col-span-1">
                    {prodForm.presentaciones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeNewProdPresRow(idx)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Quitar presentación"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-bold text-amber-400 hover:bg-stone-800 sm:col-span-2 lg:col-span-3"
          >
            Guardar producto y presentaciones
          </button>
        </form>
      )}

      {/* Buscador y atajos rápidos por categoría */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar producto o marca..."
            className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-amber-500 focus:outline-none"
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

      {/* Lista de productos */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {productos.map((prod) => (
            <div
              key={prod.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white">
                    {prod.imagenUrl ? (
                      <img
                        src={prod.imagenUrl}
                        alt={prod.nombre}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-stone-400">
                        <Beer className="h-6 w-6 stroke-[1.5]" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase text-amber-700">
                        {prod.categoriaNombre} · {prod.marca}
                      </span>
                      {!prod.activo && (
                        <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-600">
                          Inactivo
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-stone-900">
                      {prod.nombre}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      editingProdId === prod.id
                        ? setEditingProdId(null)
                        : startEditProducto(prod)
                    }
                    title="Editar producto"
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteProducto(prod)}
                    title="Eliminar producto"
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Editor rápido de stock unificado (se oculta al editar el producto para unificar en un solo botón Guardar) */}
                {editingProdId !== prod.id && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-stone-500">
                      Stock (u.):
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={stockDrafts[prod.id] ?? prod.stockUnidades}
                      onChange={(e) =>
                        setStockDrafts((d) => ({ ...d, [prod.id]: e.target.value }))
                      }
                      className="w-24 rounded-xl border border-stone-300 px-2.5 py-1.5 text-sm font-bold text-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveStock(prod.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Guardar stock
                    </button>
                  </div>
                )}
              </div>

              {/* Formulario de edición de producto (unificado con stock) */}
              {editingProdId === prod.id && (
                <form
                  onSubmit={handleUpdateProducto}
                  className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <select
                    required
                    value={editProdForm.categoriaId}
                    onChange={(e) =>
                      setEditProdForm((f) => ({ ...f, categoriaId: e.target.value }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={editProdForm.nombre}
                    onChange={(e) =>
                      setEditProdForm((f) => ({ ...f, nombre: e.target.value }))
                    }
                    placeholder="Nombre"
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={editProdForm.marca}
                    onChange={(e) =>
                      setEditProdForm((f) => ({ ...f, marca: e.target.value }))
                    }
                    placeholder="Marca"
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50">
                      {uploadingImage ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingImage ? 'Subiendo...' : 'Subir foto'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingImage}
                        onChange={(e) => handleImageFileSelect(e, setEditProdForm)}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      value={editProdForm.imagenUrl}
                      onChange={(e) =>
                        setEditProdForm((f) => ({ ...f, imagenUrl: e.target.value }))
                      }
                      placeholder="URL imagen WebP"
                      className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    {editProdForm.imagenUrl && (
                      <img
                        src={editProdForm.imagenUrl}
                        alt="Vista previa"
                        className="h-7 w-7 shrink-0 rounded border border-stone-200 object-cover"
                      />
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editProdForm.stockUnidades}
                    onChange={(e) =>
                      setEditProdForm((f) => ({ ...f, stockUnidades: e.target.value }))
                    }
                    placeholder="Stock en unidades"
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={editProdForm.descripcion}
                    onChange={(e) =>
                      setEditProdForm((f) => ({ ...f, descripcion: e.target.value }))
                    }
                    placeholder="Descripción"
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center gap-4 px-1 text-xs sm:col-span-2 lg:col-span-3">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editProdForm.esRetornable}
                        onChange={(e) =>
                          setEditProdForm((f) => ({ ...f, esRetornable: e.target.checked }))
                        }
                      />
                      Retornable
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editProdForm.activo}
                        onChange={(e) =>
                          setEditProdForm((f) => ({ ...f, activo: e.target.checked }))
                        }
                      />
                      Activo
                    </label>
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-amber-400 hover:bg-stone-800"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Guardar cambios
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProdId(null)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {/* Presentaciones del producto (clic en lápiz para editar precio/datos) */}
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                {(prod.presentaciones || []).map((pres) => {
                  const isEditingThis = editingPres?.id === pres.id;
                  return (
                    <div
                      key={pres.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                        isEditingThis
                          ? 'border-amber-500 bg-amber-50 text-amber-950'
                          : pres.activo
                            ? 'border-stone-200 bg-stone-50 text-stone-700'
                            : 'border-stone-200 bg-stone-100 text-stone-400 line-through'
                      }`}
                    >
                      <span>
                        <strong>{pres.nombre}</strong> (x{pres.cantidadUnidades} u.) ·{' '}
                        <strong className="text-stone-950">
                          {formatArs(pres.precioVenta)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isEditingThis
                            ? setEditingPres(null)
                            : startEditPresentacion(prod.id, pres)
                        }
                        title="Editar precio / presentación"
                        className="rounded p-0.5 text-stone-500 hover:bg-amber-200/70 hover:text-stone-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePresentacion(pres)}
                        title="Eliminar presentación"
                        className="rounded p-0.5 text-stone-400 hover:bg-red-100 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setEditingPres(null);
                    setPresProductId(presProductId === prod.id ? null : prod.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-amber-500 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar presentación
                </button>
              </div>

              {/* Formulario editar presentación / precio */}
              {editingPres?.productoId === prod.id && (
                <form
                  onSubmit={handleUpdatePresentacion}
                  className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3 sm:grid-cols-5"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nombre"
                    value={editPresForm.nombre}
                    onChange={(e) =>
                      setEditPresForm((f) => ({ ...f, nombre: e.target.value }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Unidades"
                    value={editPresForm.cantidadUnidades}
                    onChange={(e) =>
                      setEditPresForm((f) => ({ ...f, cantidadUnidades: e.target.value }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="Precio ARS"
                    value={editPresForm.precioVenta}
                    onChange={(e) =>
                      setEditPresForm((f) => ({ ...f, precioVenta: e.target.value }))
                    }
                    className="rounded-lg border border-amber-500 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <label className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={editPresForm.activo}
                      onChange={(e) =>
                        setEditPresForm((f) => ({ ...f, activo: e.target.checked }))
                      }
                    />
                    Activa
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-stone-800"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPres(null)}
                      className="rounded-lg border border-stone-300 bg-white p-1.5 text-stone-500 hover:text-stone-800"
                      aria-label="Cancelar edición"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </form>
              )}

              {/* Formulario agregar nueva presentación */}
              {presProductId === prod.id && (
                <form
                  onSubmit={handleCreatePresentacion}
                  className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-4"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nombre (Pack x2)"
                    value={presForm.nombre}
                    onChange={(e) => setPresForm((f) => ({ ...f, nombre: e.target.value }))}
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Unidades (2)"
                    value={presForm.cantidadUnidades}
                    onChange={(e) =>
                      setPresForm((f) => ({ ...f, cantidadUnidades: e.target.value }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="Precio ARS"
                    value={presForm.precioVenta}
                    onChange={(e) =>
                      setPresForm((f) => ({ ...f, precioVenta: e.target.value }))
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-stone-800"
                  >
                    Crear
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

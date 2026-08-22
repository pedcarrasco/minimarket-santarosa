import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  Search,
  Barcode,
  Edit2,
  Trash2,
  Package,
  Layers,
  Filter,
  Tag
} from 'lucide-react';
import { Product, Category } from '../../types';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency } from '../../utils/formatters';
import { ProductFormModal } from './ProductFormModal';

export const ProductsView: React.FC = () => {
  const { settings } = useSettings();
  const { success, error } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Delete confirmation modal
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, cats] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err: any) {
      error('Error al cargar productos', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      setIsDeleting(true);
      await api.deleteProduct(deletingProduct.id);
      success('Producto eliminado', `"${deletingProduct.name}" fue eliminado.`);
      setDeletingProduct(null);
      loadData();
    } catch (err: any) {
      error('Error al eliminar', err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredProducts = products.filter((prod) => {
    if (selectedCategory !== 'all' && String(prod.category_id) !== selectedCategory) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.barcode.toLowerCase().includes(q) ||
        (prod.description || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />
            Catálogo y Maestro de Productos
          </h3>
          <p className="text-xs text-slate-400">
            Administra precios de costo, precios de venta y códigos de barras únicos
          </p>
        </div>

        <button
          id="products-create-button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-102 active:scale-98"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Registrar Producto</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="products-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, código de barra o descripción..."
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
          />
        </div>

        <div className="w-full sm:w-64">
          <select
            id="products-category-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
          >
            <option value="all">Todas las Categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">
          <div className="animate-spin w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-xs">Cargando productos...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-xs">
          <Barcode className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No hay productos registrados
          </h4>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Comience creando el catálogo de artículos de su negocio.
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-blue-500/20"
          >
            <PlusCircle className="w-4 h-4" /> + Agregar producto
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-xs">
          <Barcode className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            No hay productos que coincidan
          </h4>
          <p className="text-xs text-slate-400 mt-1">
            Intente con otra búsqueda o agregue un nuevo producto al catálogo.
          </p>
          <button
            onClick={handleOpenCreate}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" /> + Agregar producto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((prod) => {
            const isZero = prod.stock <= 0;
            const isLow = prod.stock > 0 && prod.stock <= prod.minimum_stock;
            const profit = Math.max(0, prod.sale_price - prod.purchase_price);

            return (
              <div
                key={prod.id}
                className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Category badge & Barcode */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 truncate">
                      {prod.category_name || 'Sin categoría'}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-850 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-750">
                      {prod.barcode}
                    </span>
                  </div>

                  {/* Name & Description */}
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-tight">
                    {prod.name}
                  </h4>
                  {prod.description && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {prod.description}
                    </p>
                  )}

                  {/* Prices & Stock Grid */}
                  <div className="grid grid-cols-3 gap-2 mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-850/70 border border-slate-100 dark:border-slate-800 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Costo</span>
                      <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {formatCurrency(prod.purchase_price, settings.currency_symbol)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-blue-600 dark:text-blue-400 block font-bold">Venta</span>
                      <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatCurrency(prod.sale_price, settings.currency_symbol)}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Stock</span>
                      <span
                        className={`text-xs font-mono font-bold ${
                          isZero
                            ? 'text-rose-600'
                            : isLow
                            ? 'text-orange-600'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {prod.stock} un.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer with Profit & Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono">
                    Margen: +{formatCurrency(profit, settings.currency_symbol)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors"
                      title="Editar producto"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingProduct(prod)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                      title="Eliminar producto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <ProductFormModal
        isOpen={isModalOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadData}
      />

      {/* Delete Confirmation Modal */}
      {deletingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                ¿Eliminar este producto?
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Se eliminará permanentemente <strong>"{deletingProduct.name}"</strong> del catálogo.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteProduct}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-700/20"
              >
                {isDeleting ? 'Eliminando...' : 'Sí, Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

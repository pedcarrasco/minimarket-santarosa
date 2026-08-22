import React, { useState, useEffect } from 'react';
import {
  Package,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  AlertTriangle,
  Plus,
  Minus,
  Edit2,
  CheckCircle,
  XCircle,
  Layers,
  X
} from 'lucide-react';
import { Product, Category } from '../../types';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface InventoryViewProps {
  onEditProduct?: (product: Product) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ onEditProduct }) => {
  const { settings } = useSettings();
  const { success, error } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters & Sorting
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name_asc');

  // Quick stock adjustment modal state
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(0);
  const [adjustMode, setAdjustMode] = useState<'add' | 'set'>('add');
  const [adjustLoading, setAdjustLoading] = useState<boolean>(false);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const [prods, cats] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err: any) {
      error('Error al cargar inventario', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  // Filter & sort logic
  const filteredProducts = products
    .filter((prod) => {
      // Category filter
      if (selectedCategory !== 'all' && String(prod.category_id) !== selectedCategory) {
        return false;
      }

      // Status filter
      if (selectedStatus === 'available' && prod.stock <= prod.minimum_stock) {
        return false;
      }
      if (selectedStatus === 'low_stock' && (prod.stock <= 0 || prod.stock > prod.minimum_stock)) {
        return false;
      }
      if (selectedStatus === 'out_of_stock' && prod.stock > 0) {
        return false;
      }

      // Search query
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesName = prod.name.toLowerCase().includes(query);
        const matchesBarcode = prod.barcode.toLowerCase().includes(query);
        const matchesCategory = (prod.category_name || '').toLowerCase().includes(query);
        if (!matchesName && !matchesBarcode && !matchesCategory) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'stock_asc') return a.stock - b.stock;
      if (sortBy === 'stock_desc') return b.stock - a.stock;
      if (sortBy === 'price_asc') return a.sale_price - b.sale_price;
      if (sortBy === 'price_desc') return b.sale_price - a.sale_price;
      return 0;
    });

  // Handle stock adjustment
  const handleSaveStockAdjustment = async () => {
    if (!adjustingProduct) return;

    try {
      setAdjustLoading(true);
      if (adjustMode === 'add') {
        await api.adjustStock(adjustingProduct.id, { adjustment: adjustAmount });
      } else {
        await api.adjustStock(adjustingProduct.id, { newStock: adjustAmount });
      }

      success('Stock actualizado', `Se modificó el inventario de "${adjustingProduct.name}".`);
      setAdjustingProduct(null);
      fetchInventory();
    } catch (err: any) {
      error('Error al actualizar stock', err.message);
    } finally {
      setAdjustLoading(false);
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Código de barras',
      'Nombre',
      'Categoría',
      'Precio compra',
      'Precio venta',
      'Stock actual',
      'Stock mínimo',
      'Estado',
    ];
    const rows = filteredProducts.map((p) => [
      `"${p.barcode}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category_name || 'Sin categoría'}"`,
      p.purchase_price,
      p.sale_price,
      p.stock,
      p.minimum_stock,
      p.stock <= 0 ? 'Sin stock' : p.stock <= p.minimum_stock ? 'Bajo stock' : 'Disponible',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `inventario_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600" />
              Control de Inventario y Existencias
            </h3>
            <p className="text-xs text-slate-400">
              Mostrando {filteredProducts.length} de {products.length} productos registrados
            </p>
          </div>

          <button
            onClick={exportToCSV}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="inventory-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o código..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              id="inventory-category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todas las Categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              id="inventory-status-filter"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todos los Estados</option>
              <option value="available">🟢 Disponible (Stock normal)</option>
              <option value="low_stock">🟡 Bajo Stock (Alerta)</option>
              <option value="out_of_stock">🔴 Sin Stock (Agotado)</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="relative">
            <select
              id="inventory-sort-filter"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="name_asc">Nombre (A - Z)</option>
              <option value="name_desc">Nombre (Z - A)</option>
              <option value="stock_asc">Stock (Menor a Mayor)</option>
              <option value="stock_desc">Stock (Mayor a Menor)</option>
              <option value="price_asc">Precio (Menor a Mayor)</option>
              <option value="price_desc">Precio (Mayor a Menor)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Código</th>
                <th className="py-3.5 px-4">Producto</th>
                <th className="py-3.5 px-4">Categoría</th>
                <th className="py-3.5 px-4 text-right">P. Compra</th>
                <th className="py-3.5 px-4 text-right">P. Venta</th>
                <th className="py-3.5 px-4 text-center">Stock Actual</th>
                <th className="py-3.5 px-4 text-center">Stock Mínimo</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2" />
                    Cargando inventario...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        No hay productos registrados
                      </p>
                      <p className="text-xs text-slate-400">
                        Agregue productos para comenzar a gestionar el stock de su negocio.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No se encontraron productos con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const isZero = prod.stock <= 0;
                  const isLow = prod.stock > 0 && prod.stock <= prod.minimum_stock;

                  return (
                    <tr
                      key={prod.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-600 dark:text-slate-400">
                        {prod.barcode}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">
                          {prod.name}
                        </span>
                        {prod.description && (
                          <span className="text-[11px] text-slate-400 block truncate max-w-xs">
                            {prod.description}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {prod.category_name || 'Sin categoría'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                        {formatCurrency(prod.purchase_price, settings.currency_symbol)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(prod.sale_price, settings.currency_symbol)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        <span
                          className={`text-sm ${
                            isZero
                              ? 'text-rose-600 dark:text-rose-400'
                              : isLow
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {prod.stock}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-slate-500">
                        {prod.minimum_stock}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isZero
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : isLow
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          }`}
                        >
                          {isZero ? '🔴 Sin stock' : isLow ? '🟡 Bajo stock' : '🟢 Disponible'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setAdjustingProduct(prod);
                              setAdjustAmount(0);
                              setAdjustMode('add');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-blue-950/40 text-slate-700 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 font-semibold text-[11px] border border-slate-200 dark:border-slate-700 transition-colors"
                          >
                            Ajustar Stock
                          </button>
                          {onEditProduct && (
                            <button
                              onClick={() => onEditProduct(prod)}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
                              title="Editar producto"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Ajustar Existencias
                </h4>
                <p className="text-xs text-slate-500 truncate max-w-xs">{adjustingProduct.name}</p>
              </div>
              <button
                onClick={() => setAdjustingProduct(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-between text-xs">
                <span className="text-slate-500">Stock Actual en Sistema:</span>
                <span className="font-bold text-sm font-mono text-slate-900 dark:text-slate-100">
                  {adjustingProduct.stock} unidades
                </span>
              </div>

              {/* Mode toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('add');
                    setAdjustAmount(0);
                  }}
                  className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                    adjustMode === 'add'
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Sumar / Restar unidades
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('set');
                    setAdjustAmount(adjustingProduct.stock);
                  }}
                  className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                    adjustMode === 'set'
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Establecer stock exacto
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {adjustMode === 'add' ? 'Cantidad a sumar o restar (ej: +10 o -3)' : 'Nuevo stock total'}
                </label>
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(parseInt(e.target.value) || 0)}
                  autoFocus
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-base font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs flex justify-between">
                <span className="text-slate-500">Nuevo stock resultante:</span>
                <span className="font-bold font-mono text-blue-600 dark:text-blue-400">
                  {adjustMode === 'add'
                    ? Math.max(0, adjustingProduct.stock + adjustAmount)
                    : Math.max(0, adjustAmount)}{' '}
                  unidades
                </span>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustingProduct(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveStockAdjustment}
                  disabled={adjustLoading}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
                >
                  {adjustLoading ? 'Guardando...' : 'Aplicar Ajuste'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

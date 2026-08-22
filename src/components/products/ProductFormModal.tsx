import React, { useState, useEffect } from 'react';
import { X, Barcode, Save, Sparkles, AlertCircle, Percent } from 'lucide-react';
import { Product, Category } from '../../types';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency } from '../../utils/formatters';

interface ProductFormModalProps {
  product: Product | null; // null for creating, object for editing
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  product,
  categories,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { settings } = useSettings();
  const { success, error } = useNotification();

  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [purchasePrice, setPurchasePrice] = useState<number | string>(0);
  const [salePrice, setSalePrice] = useState<number | string>(0);
  const [stock, setStock] = useState<number | string>(0);
  const [minimumStock, setMinimumStock] = useState<number | string>(settings.default_min_stock || 5);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setBarcode(product.barcode || '');
      setName(product.name || '');
      setDescription(product.description || '');
      setCategoryId(product.category_id ? String(product.category_id) : '');
      setPurchasePrice(product.purchase_price || 0);
      setSalePrice(product.sale_price || 0);
      setStock(product.stock || 0);
      setMinimumStock(product.minimum_stock ?? settings.default_min_stock ?? 5);
    } else {
      // Defaults for new product
      setBarcode('');
      setName('');
      setDescription('');
      setCategoryId(categories.length > 0 ? String(categories[0].id) : '');
      setPurchasePrice(0);
      setSalePrice(0);
      setStock(10);
      setMinimumStock(settings.default_min_stock || 5);
    }
    setFormError(null);
  }, [product, isOpen, categories, settings]);

  if (!isOpen) return null;

  // Generate random 13-digit EAN barcode
  const generateRandomBarcode = () => {
    const prefix = '780'; // Common Chilean/Latin prefix
    let randomDigits = '';
    for (let i = 0; i < 9; i++) {
      randomDigits += Math.floor(Math.random() * 10).toString();
    }
    const fullCode = prefix + randomDigits;
    setBarcode(fullCode);
  };

  const pPrice = Number(purchasePrice) || 0;
  const sPrice = Number(salePrice) || 0;
  const profitMargin = pPrice > 0 ? (((sPrice - pPrice) / pPrice) * 100).toFixed(1) : '100';
  const unitProfit = Math.max(0, sPrice - pPrice);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!barcode.trim()) {
      setFormError('El código de barras es obligatorio.');
      return;
    }
    if (!name.trim()) {
      setFormError('El nombre del producto es obligatorio.');
      return;
    }
    if (sPrice <= 0) {
      setFormError('El precio de venta debe ser mayor a 0.');
      return;
    }

    try {
      setLoading(true);
      const payload: Partial<Product> = {
        barcode: barcode.trim(),
        name: name.trim(),
        description: description.trim(),
        category_id: categoryId ? Number(categoryId) : null,
        purchase_price: pPrice,
        sale_price: sPrice,
        stock: Number(stock) || 0,
        minimum_stock: Number(minimumStock) || 5,
      };

      if (product?.id) {
        await api.updateProduct(product.id, payload);
        success('Producto actualizado', `Se guardaron los cambios para "${name.trim()}".`);
      } else {
        await api.createProduct(payload);
        success('Producto registrado', `"${name.trim()}" fue agregado al catálogo.`);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar el producto.');
      error('Error al guardar', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {product ? 'Editar Producto' : 'Registrar Nuevo Producto'}
              </h3>
              <p className="text-xs text-slate-500">
                {product ? 'Modifique los datos del producto' : 'Complete el formulario para ingresarlo al catálogo'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Banner */}
        {formError && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Barcode Field */}
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Código de Barras *
                </label>
                <button
                  type="button"
                  onClick={generateRandomBarcode}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> Generar automático
                </button>
              </div>
              <div className="relative">
                <input
                  id="product-barcode-input"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Escanee con el lector USB o escriba el código..."
                  required
                  autoFocus={!product}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Name */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Nombre del Producto *
              </label>
              <input
                id="product-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Bebida Coca-Cola 500ml"
                required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Categoría
              </label>
              <select
                id="product-category-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Sin categoría --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Descripción / Detalle
              </label>
              <input
                id="product-description-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Botella desechable 500cc"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Purchase Price */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Precio de Compra (Costo)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  {settings.currency_symbol}
                </span>
                <input
                  id="product-purchase-price-input"
                  type="number"
                  min={0}
                  step="any"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Sale Price */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Precio de Venta (Público) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  {settings.currency_symbol}
                </span>
                <input
                  id="product-sale-price-input"
                  type="number"
                  min={0}
                  step="any"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  required
                  className="w-full pl-8 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-blue-600 dark:text-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Stock Inicial */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Stock Actual (Unidades) *
              </label>
              <input
                id="product-stock-input"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Stock Mínimo */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Stock Mínimo (Alerta)
              </label>
              <input
                id="product-min-stock-input"
                type="number"
                min={0}
                value={minimumStock}
                onChange={(e) => setMinimumStock(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Profit calculation helper card */}
          <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-blue-600" />
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                Margen de ganancia: <strong className="text-slate-900 dark:text-slate-100">+{profitMargin}%</strong>
              </span>
            </div>
            <span className="text-blue-700 dark:text-blue-300 font-bold font-mono">
              Ganancia: {formatCurrency(unitProfit, settings.currency_symbol)} / unidad
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              id="product-save-button"
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-101"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{product ? 'Guardar Cambios' : 'Registrar Producto'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import {
  Barcode,
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Check,
  Zap,
  PackageX,
  PlusCircle,
  Tag
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Product, Category, CartItem, PaymentMethod, Sale, NavigationTab } from '../../types';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';
import { posAudio } from '../../utils/audio';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';
import { CameraScannerModal } from './CameraScannerModal';
import { ProductFormModal } from '../products/ProductFormModal';

interface PosViewProps {
  onNavigate?: (tab: NavigationTab) => void;
}

export const PosView: React.FC<PosViewProps> = ({ onNavigate }) => {
  const { settings } = useSettings();
  const { user } = useAuth();
  const { success, error, warning } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [barcodeInput, setBarcodeInput] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isProcessingSale, setIsProcessingSale] = useState<boolean>(false);

  // Pagination & clock
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState<string>('');

  // Modals state
  const [isPaymentOpen, setIsPaymentOpen] = useState<boolean>(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState<boolean>(false);
  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState<boolean>(false);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState<boolean>(false);
  const [lastCompletedSale, setLastCompletedSale] = useState<Sale | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  // Update real-time clock for POS header
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('es-CL', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Load initial products and categories
  const loadCatalog = async () => {
    try {
      setLoading(true);
      const [prodsData, catsData] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      setProducts(prodsData);
      setCategories(catsData);
    } catch (err: any) {
      error('Error al cargar catálogo', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  // Maintain focus on barcode input for immediate scanner readiness
  useEffect(() => {
    const anyModalOpen =
      isPaymentOpen ||
      isReceiptOpen ||
      isCameraScannerOpen ||
      isAddProductModalOpen;

    if (!anyModalOpen) {
      barcodeInputRef.current?.focus();
    }
  }, [
    isPaymentOpen,
    isReceiptOpen,
    isCameraScannerOpen,
    isAddProductModalOpen,
  ]);

  // Global scanner listener for USB barcode scanners (HID keyboard)
  useEffect(() => {
    let scanBuffer = '';
    let lastKeyTime = Date.now();

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isInput = activeTag === 'input' || activeTag === 'textarea';

      // Shortcut F9 to finalize sale
      if (e.key === 'F9' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        if (cart.length > 0) {
          setIsPaymentOpen(true);
        }
        return;
      }

      if (isInput && document.activeElement !== barcodeInputRef.current) {
        return;
      }

      const currentTime = Date.now();
      if (currentTime - lastKeyTime > 100) {
        scanBuffer = '';
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (scanBuffer.length >= 3) {
          e.preventDefault();
          handleBarcodeScan(scanBuffer);
          scanBuffer = '';
        }
      } else if (e.key.length === 1) {
        scanBuffer += e.key;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [products, cart]);

  // Handle barcode scanned or submitted
  const handleBarcodeScan = async (codeToSearch: string) => {
    const cleanCode = codeToSearch.trim();
    if (!cleanCode) return;

    const foundProduct = products.find(
      (p) => p.barcode.toLowerCase() === cleanCode.toLowerCase()
    );

    if (foundProduct) {
      addToCart(foundProduct);
      setBarcodeInput('');
      posAudio.playScanBeep();
    } else {
      try {
        const prod = await api.getProductByBarcode(cleanCode);
        if (prod) {
          addToCart(prod);
          setBarcodeInput('');
          posAudio.playScanBeep();
        }
      } catch (err) {
        posAudio.playErrorBuzz();
        error('Código no encontrado', `No existe producto con código: ${cleanCode}`);
      }
    }
    barcodeInputRef.current?.focus();
  };

  const handleBarcodeFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (barcodeInput.trim()) {
      handleBarcodeScan(barcodeInput);
    }
  };

  // Add product to cart
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      posAudio.playErrorBuzz();
      warning('Sin existencias', `El producto "${product.name}" está agotado.`);
      return;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);

      if (existingIndex > -1) {
        const currentItem = prevCart[existingIndex];
        if (currentItem.quantity + 1 > product.stock) {
          posAudio.playErrorBuzz();
          warning('Límite de stock', `Solo hay ${product.stock} unidades de "${product.name}".`);
          return prevCart;
        }

        const updated = [...prevCart];
        const newQty = currentItem.quantity + 1;
        updated[existingIndex] = {
          ...currentItem,
          quantity: newQty,
          subtotal: newQty * currentItem.unit_price,
        };
        return updated;
      } else {
        return [
          ...prevCart,
          {
            product,
            quantity: 1,
            unit_price: product.sale_price,
            subtotal: product.sale_price,
          },
        ];
      }
    });
  };

  // Update item quantity in cart
  const updateQuantity = (productId: number, delta: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.product.stock) {
              warning(
                'Límite de stock',
                `Solo hay ${item.product.stock} unidades de "${item.product.name}".`
              );
              return item;
            }
            return {
              ...item,
              quantity: newQty,
              subtotal: newQty * item.unit_price,
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  // Remove from cart
  const removeFromCart = (productId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
    posAudio.playScanBeep();
  };

  // Clear cart
  const clearCart = () => {
    if (cart.length === 0) return;
    setCart([]);
  };

  // Filter products by category and search
  const filteredProducts = products.filter((prod) => {
    const matchesCategory =
      selectedCategory === 'all' || String(prod.category_id) === selectedCategory;
    const matchesSearch =
      !searchTerm ||
      prod.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (prod.description && prod.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Items per page for 4x4 grid
  const ITEMS_PER_PAGE = 16;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Totals calculations
  const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);

  // Confirm and register sale
  const handleConfirmSale = async (paymentMethod: PaymentMethod, cashReceived: number) => {
    try {
      setIsProcessingSale(true);

      const salePayload = {
        total: totalAmount,
        payment_method: paymentMethod,
        cash_received: cashReceived,
        cash_change: Math.max(0, cashReceived - totalAmount),
        items: cart.map((item) => ({
          product_id: item.product.id,
          product_name: item.product.name,
          barcode: item.product.barcode,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
        })),
      };

      const res = await api.createSale(salePayload);
      posAudio.playCashRegister();

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });

      success(
        'Venta registrada',
        `Comprobante #${res.sale.id} por ${formatCurrency(res.sale.total, settings.currency_symbol)}`
      );

      setLastCompletedSale({
        ...res.sale,
        items: cart.map((c) => ({
          product_id: c.product.id,
          product_name: c.product.name,
          barcode: c.product.barcode,
          quantity: c.quantity,
          unit_price: c.unit_price,
          subtotal: c.subtotal,
        })),
      });

      setIsPaymentOpen(false);
      setIsReceiptOpen(true);
      clearCart();
      loadCatalog();
    } catch (err: any) {
      posAudio.playErrorBuzz();
      error('Error al procesar venta', err.message);
    } finally {
      setIsProcessingSale(false);
    }
  };

  // Scroll categories horizontally
  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoryScrollRef.current) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      categoryScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="h-full flex flex-col bg-white text-zinc-900 select-none overflow-hidden font-sans">
      {/* 1. TOP ACTION & SEARCH SUB-HEADER (Matching reference screenshot) */}
      <div className="bg-[#eef0f3] border-b border-zinc-300 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0 select-none">
        {/* Left Action Buttons: Nueva Venta */}
        <div className="flex items-center gap-2">
          {/* Nueva Venta (Red button) */}
          <button
            type="button"
            id="pos-btn-nueva-venta"
            onClick={clearCart}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-[#d9534f] hover:bg-[#c9302c] active:scale-98 text-white text-xs font-black tracking-wide shadow-xs transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="uppercase">NUEVA VENTA</span>
          </button>
        </div>

        {/* Right Search Bar: Código de producto, Nombre de producto, Shuffle */}
        <div className="flex items-center gap-2 flex-1 max-w-xl justify-end">
          {/* Barcode input with scan icon */}
          <form onSubmit={handleBarcodeFormSubmit} className="flex items-center flex-1 max-w-[200px]">
            <input
              ref={barcodeInputRef}
              type="text"
              placeholder="codigo de producto"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-l-xs px-2.5 py-1 text-xs focus:outline-none focus:border-blue-500 placeholder:text-zinc-400 font-sans"
            />
            <button
              type="submit"
              className="bg-zinc-200 hover:bg-zinc-300 border border-l-0 border-zinc-300 text-zinc-600 px-2 py-1.5 rounded-r-xs flex items-center justify-center"
              title="Escanear o buscar por código"
            >
              <Barcode className="w-3.5 h-3.5 text-zinc-700" />
            </button>
          </form>

          {/* Name search input with tag/search icon */}
          <div className="flex items-center flex-1 max-w-[220px]">
            <input
              type="text"
              placeholder="Nombre de producto"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-l-xs px-2.5 py-1 text-xs focus:outline-none focus:border-blue-500 placeholder:text-zinc-400 font-sans"
            />
            <button
              type="button"
              onClick={() => {
                if (searchTerm) setSearchTerm('');
              }}
              className="bg-zinc-200 hover:bg-zinc-300 border border-l-0 border-zinc-300 text-zinc-600 px-2 py-1.5 rounded-r-xs flex items-center justify-center"
              title="Buscar por nombre"
            >
              <Search className="w-3.5 h-3.5 text-zinc-700" />
            </button>
          </div>

          {/* Cyan reload/shuffle button */}
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setBarcodeInput('');
              setSelectedCategory('all');
              loadCatalog();
            }}
            className="w-8 h-7 bg-[#4dd0e1] hover:bg-[#26c6da] text-white rounded-xs flex items-center justify-center shadow-xs transition-colors"
            title="Restablecer filtros y recargar"
          >
            <Zap className="w-4 h-4 fill-white" />
          </button>
        </div>
      </div>

      {/* 2. MAIN 3-COLUMN POS WORKSPACE (Exact layout from screenshot) */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-white">
        
        {/* COLUMN 1 (LEFT): Vertical Categories Stack (~180px) */}
        <div className="w-full md:w-44 lg:w-48 bg-[#f4f5f7] border-r border-zinc-200 flex flex-col shrink-0 overflow-hidden select-none">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1.5">
            {categories.length === 0 ? (
              <div className="py-6 px-2 text-center space-y-3">
                <Tag className="w-6 h-6 text-zinc-400 mx-auto" />
                <p className="text-xs font-bold text-zinc-600">No hay categorías creadas</p>
                <button
                  type="button"
                  onClick={() => onNavigate ? onNavigate('categories') : null}
                  className="w-full py-2 px-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-xs text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  + Crear categoría
                </button>
              </div>
            ) : (
              <>
                {/* "Todos" Category item */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setCurrentPage(1);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xs font-semibold text-xs transition-all ${
                    selectedCategory === 'all'
                      ? 'bg-[#5cb85c] text-white font-bold shadow-xs'
                      : 'bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200'
                  }`}
                >
                  Todos
                </button>

                {/* List of categories */}
                {categories.map((c) => {
                  const isSelected = selectedCategory === String(c.id) || selectedCategory === c.name;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(String(c.id));
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xs font-medium text-xs transition-all truncate ${
                        isSelected
                          ? 'bg-[#5cb85c] text-white font-black shadow-xs'
                          : 'bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* COLUMN 2 (CENTER): Product Cards Grid */}
        <div className="flex-1 flex flex-col bg-[#ffffff] overflow-hidden min-w-0">
          <div className="flex-1 p-3 overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-[#5cb85c] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : products.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                <PackageX className="w-12 h-12 stroke-1 text-zinc-300 mb-2" />
                <p className="font-bold text-sm text-zinc-700">No hay productos registrados</p>
                <p className="text-xs text-zinc-400 mt-0.5 mb-3">
                  Comience agregando los productos de su inventario
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddProductModalOpen(true)}
                  className="px-4 py-2 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-xs text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  + Agregar producto
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
                <PackageX className="w-12 h-12 stroke-1 text-zinc-300 mb-2" />
                <p className="font-bold text-sm text-zinc-700">No hay productos en esta categoría</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Seleccione otra categoría o agregue un nuevo producto
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddProductModalOpen(true)}
                  className="mt-3 px-3 py-1.5 bg-[#5cb85c] hover:bg-[#4cae4c] text-white rounded-xs text-xs font-bold shadow-xs transition-colors inline-flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  + Agregar producto
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {paginatedProducts.map((prod) => {
                  const isOutOfStock = prod.stock <= 0;
                  const fallbackImage =
                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80';
                  const imageUrl = prod.image_url || fallbackImage;

                  return (
                    <div
                      key={prod.id}
                      onClick={() => {
                        if (!isOutOfStock) {
                          addToCart(prod);
                          posAudio.playScanBeep();
                        }
                      }}
                      className={`relative flex flex-col rounded-xs border transition-all select-none group bg-white ${
                        isOutOfStock
                          ? 'border-zinc-200 opacity-60 cursor-not-allowed bg-zinc-50'
                          : 'border-zinc-200 hover:border-[#5cb85c] cursor-pointer hover:shadow-md'
                      }`}
                    >
                      {/* Top Price Tag (Green Pill / Badge from screenshot) */}
                      <div className="p-1.5 flex justify-center">
                        <span className="w-full text-center py-0.5 px-2 rounded-xs bg-[#e8f5e9] border border-[#c8e6c9] text-[#2e7d32] font-black text-xs font-mono">
                          $ {Math.round(prod.sale_price).toLocaleString('es-CL')}
                        </span>
                      </div>

                      {/* Middle: Clean Product Image */}
                      <div className="relative h-24 sm:h-28 w-full bg-white flex items-center justify-center p-1.5 overflow-hidden">
                        <img
                          src={imageUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-150"
                          loading="lazy"
                        />

                        {/* Sold Out Overlay */}
                        {isOutOfStock && (
                          <div className="absolute inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center z-10">
                            <span className="px-2 py-0.5 bg-rose-600 text-white text-[10px] font-black uppercase rounded-xs">
                              Agotado
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Bottom: Uppercase Product Name in Gray Box */}
                      <div className="p-1.5 bg-[#f8f9fa] border-t border-zinc-200 text-center">
                        <h4 className="font-bold text-[11px] text-zinc-800 truncate uppercase tracking-tight">
                          {prod.name}
                        </h4>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Center Pagination (if multiple pages) */}
          {totalPages > 1 && (
            <div className="py-2 bg-[#f8f9fa] border-t border-zinc-200 flex items-center justify-center gap-1.5 shrink-0">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-xs font-mono font-bold text-xs transition-colors ${
                    currentPage === page
                      ? 'bg-[#5cb85c] text-white shadow-xs'
                      : 'bg-white hover:bg-zinc-200 text-zinc-700 border border-zinc-300'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* COLUMN 3 (RIGHT): "Pedido de la venta" Order Ticket (~380px-420px) */}
        <div className="w-full md:w-[380px] lg:w-[410px] xl:w-[430px] flex flex-col bg-white border-l border-zinc-300 shrink-0 shadow-lg z-10 overflow-hidden">
          
          {/* Blue Solid Header: "Pedido de la venta" */}
          <div className="bg-[#5b9bd5] text-white py-2 px-4 text-center shrink-0">
            <h3 className="text-sm font-black tracking-wide uppercase">Pedido de la venta</h3>
          </div>

          {/* Big Green Total Display Box */}
          <div className="p-3 bg-white border-b border-zinc-200 flex items-center gap-2">
            <div className="w-10 h-11 bg-zinc-100 border border-zinc-300 rounded-xs flex items-center justify-center text-zinc-600 font-black text-lg">
              $
            </div>
            <div className="flex-1 bg-white border border-zinc-300 rounded-xs h-11 px-3 flex items-center justify-end">
              <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#4caf50]">
                {totalAmount.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              </span>
            </div>
          </div>

          {/* Ticket Table Header */}
          <div className="bg-zinc-50 border-b border-zinc-200 px-2 py-1.5 flex items-center text-[11px] font-bold text-zinc-600">
            <div className="w-14 shrink-0 text-center"></div>
            <div className="w-12 shrink-0 text-center">Cant.</div>
            <div className="flex-1 min-w-0 px-2">Producto</div>
            <div className="w-16 shrink-0 text-right">Vl. Unit.</div>
            <div className="w-16 shrink-0 text-right pr-1">Total</div>
          </div>

          {/* Ticket Table Rows */}
          <div className="flex-1 p-2 overflow-y-auto custom-scrollbar divide-y divide-zinc-100">
            {cart.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-4 text-zinc-400">
                <ShoppingCart className="w-8 h-8 stroke-1 text-zinc-300 mb-1" />
                <p className="font-bold text-xs text-zinc-600">Sin productos en el pedido</p>
              </div>
            ) : (
              cart.map((item, idx) => {
                return (
                  <div
                    key={item.product.id + '-' + idx}
                    className="py-1.5 flex items-center text-xs hover:bg-zinc-50"
                  >
                    {/* Action buttons: Blue '-' and Red 'x' */}
                    <div className="w-14 shrink-0 flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="w-5 h-5 bg-[#5b9bd5] hover:bg-[#4a8ac4] text-white rounded-xs flex items-center justify-center font-bold text-xs"
                        title="Restar 1"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="w-5 h-5 bg-[#e57373] hover:bg-[#d32f2f] text-white rounded-xs flex items-center justify-center font-bold text-xs"
                        title="Eliminar producto"
                      >
                        ×
                      </button>
                    </div>

                    {/* Quantity Box */}
                    <div className="w-12 shrink-0 flex justify-center">
                      <span className="w-8 py-0.5 text-center font-mono font-bold text-xs bg-white border border-zinc-300 rounded-xs text-zinc-800">
                        {item.quantity}
                      </span>
                    </div>

                    {/* Product Name */}
                    <div className="flex-1 min-w-0 px-2">
                      <p className="font-bold text-[11px] text-zinc-800 uppercase truncate">
                        {item.product.name}
                      </p>
                    </div>

                    {/* Unit Price */}
                    <div className="w-16 shrink-0 text-right font-mono text-[11px] text-zinc-600">
                      {Math.round(item.unit_price).toLocaleString('es-CL')}
                    </div>

                    {/* Total Price */}
                    <div className="w-16 shrink-0 text-right font-mono font-bold text-xs text-zinc-900 pr-1">
                      {Math.round(item.subtotal).toLocaleString('es-CL')}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Action Controls: Liquidar + Clear / Cash */}
          <div className="p-3 bg-zinc-50 border-t border-zinc-200 shrink-0 flex items-center gap-2">
            {/* Large Green "Liquidar" Button */}
            <button
              type="button"
              id="pos-pay-button"
              disabled={cart.length === 0 || isProcessingSale}
              onClick={() => setIsPaymentOpen(true)}
              className={`flex-1 py-3 px-4 rounded-xs font-black text-sm text-white uppercase tracking-wider shadow-xs transition-all flex items-center justify-center ${
                cart.length === 0 || isProcessingSale
                  ? 'bg-zinc-400 cursor-not-allowed shadow-none'
                  : 'bg-[#70be68] hover:bg-[#5fa858] active:scale-98 cursor-pointer'
              }`}
            >
              Liquidar ({formatCurrency(totalAmount, settings.currency_symbol)})
            </button>

            {/* Red button (Clear / Cancel order) */}
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={clearCart}
              className="w-11 h-11 bg-[#d9534f] hover:bg-[#c9302c] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xs flex items-center justify-center text-sm shadow-xs transition-colors"
              title="Vaciar Pedido"
            >
              <Trash2 className="w-5 h-5 text-white" />
            </button>

            {/* Cyan "$" button (Quick cash checkout) */}
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => {
                if (cart.length > 0) {
                  handleConfirmSale('EFECTIVO', totalAmount);
                }
              }}
              className="w-11 h-11 bg-[#5bc0de] hover:bg-[#31b0d5] text-white rounded-xs flex items-center justify-center font-black text-base shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Cobro rápido en efectivo exacto"
            >
              $
            </button>
          </div>
        </div>
      </div>

      {/* POS ESSENTIAL MODALS */}
      {/* 1. Payment Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        total={totalAmount}
        onClose={() => setIsPaymentOpen(false)}
        onConfirm={handleConfirmSale}
        loading={isProcessingSale}
      />

      {/* 2. Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        sale={lastCompletedSale}
        onClose={() => setIsReceiptOpen(false)}
        onNewSale={() => {
          setIsReceiptOpen(false);
          barcodeInputRef.current?.focus();
        }}
      />

      {/* 3. Camera Scanner Modal */}
      <CameraScannerModal
        isOpen={isCameraScannerOpen}
        onClose={() => setIsCameraScannerOpen(false)}
        onScan={(code) => handleBarcodeScan(code)}
      />

      {/* 4. Direct Add Product Modal */}
      <ProductFormModal
        isOpen={isAddProductModalOpen}
        product={null}
        categories={categories}
        onClose={() => setIsAddProductModalOpen(false)}
        onSuccess={() => {
          setIsAddProductModalOpen(false);
          loadCatalog();
        }}
      />
    </div>
  );
};


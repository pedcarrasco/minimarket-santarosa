import React from 'react';
import { Printer, CheckCircle, X, ShoppingBag } from 'lucide-react';
import { Sale, CartItem } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useSettings } from '../../context/SettingsContext';

interface ReceiptModalProps {
  sale: Partial<Sale> | null;
  items?: CartItem[];
  isOpen: boolean;
  onClose: () => void;
  onNewSale?: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  sale,
  items,
  isOpen,
  onClose,
  onNewSale,
}) => {
  const { settings } = useSettings();

  if (!isOpen || !sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const receiptItems =
    sale.items ||
    (items
      ? items.map((i) => ({
          product_name: i.product.name,
          quantity: i.quantity,
          unit_price: i.unit_price,
          subtotal: i.subtotal,
          barcode: i.product.barcode,
        }))
      : []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150 print:border-none print:shadow-none print:max-w-none print:w-full print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Screen only */}
        <div className="p-4 bg-[#1f2228] text-white flex items-center justify-between print:hidden border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#f85626]/20 text-[#f85626] flex items-center justify-center">
              <CheckCircle className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-wide">¡Venta Registrada Exitosamente!</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Ticket Receipt (Standard 80mm POS format) */}
        <div
          id="printable-receipt"
          className="p-6 text-zinc-800 font-mono text-xs space-y-3 bg-white print:p-2 print:text-black"
        >
          {/* Header Store Info */}
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-zinc-300">
            <div className="flex justify-center mb-1">
              <div className="w-8 h-8 rounded-full bg-[#f85626]/10 flex items-center justify-center text-[#f85626] print:hidden">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <h2 className="font-black text-base tracking-tight uppercase">
              {settings.business_name || 'EATS365 POS'}
            </h2>
            {settings.tax_id && <p className="text-[11px] text-zinc-600">RUT / ID: {settings.tax_id}</p>}
            {settings.address && <p className="text-[11px] text-zinc-600">{settings.address}</p>}
            {settings.phone && <p className="text-[11px] text-zinc-600">Tel: {settings.phone}</p>}
          </div>

          {/* Ticket Metadata */}
          <div className="space-y-1 text-[11px] text-zinc-600 pb-2 border-b border-zinc-200">
            <div className="flex justify-between">
              <span>N° Comprobante:</span>
              <span className="font-bold text-zinc-900">#{sale.id || 'NUEVA'}</span>
            </div>
            <div className="flex justify-between">
              <span>Fecha / Hora:</span>
              <span className="text-zinc-900">{formatDate(sale.created_at || new Date().toISOString())}</span>
            </div>
            <div className="flex justify-between">
              <span>Atendido por:</span>
              <span className="text-zinc-900">{sale.cashier_name || sale.user_name || 'Cajero'}</span>
            </div>
            <div className="flex justify-between">
              <span>Medio de Pago:</span>
              <span className="font-bold text-zinc-900">{sale.payment_method}</span>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-2 space-y-1.5 border-b border-dashed border-zinc-300">
            <div className="flex justify-between font-bold text-[10px] text-zinc-400 pb-1">
              <span>CANT. ARTÍCULO</span>
              <span>TOTAL</span>
            </div>
            {receiptItems.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-xs">
                <div className="pr-2 min-w-0">
                  <p className="font-bold text-zinc-900">
                    {item.quantity}x {item.product_name}
                  </p>
                  {item.barcode && (
                    <p className="text-[10px] text-zinc-400 font-mono">{item.barcode}</p>
                  )}
                </div>
                <span className="font-bold text-zinc-900 shrink-0">
                  {formatCurrency(item.subtotal, settings.currency_symbol)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals Calculation */}
          <div className="space-y-1 text-xs pt-1">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal:</span>
              <span>{formatCurrency(sale.total || 0, settings.currency_symbol)}</span>
            </div>
            <div className="flex justify-between font-black text-base text-zinc-950 pt-1.5 border-t-2 border-zinc-900">
              <span>TOTAL PAGADO:</span>
              <span>{formatCurrency(sale.total || 0, settings.currency_symbol)}</span>
            </div>
            {sale.payment_method === 'EFECTIVO' && sale.cash_received !== undefined && (
              <>
                <div className="flex justify-between text-zinc-600 pt-1">
                  <span>Efectivo recibido:</span>
                  <span>{formatCurrency(sale.cash_received, settings.currency_symbol)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Vuelto entregado:</span>
                  <span>{formatCurrency(sale.cash_change || 0, settings.currency_symbol)}</span>
                </div>
              </>
            )}
          </div>

          {/* Footer message */}
          <div className="text-center pt-3 border-t border-dashed border-zinc-300 text-[11px] text-zinc-500 space-y-1">
            <p className="font-bold text-zinc-800">¡Gracias por su preferencia!</p>
            <p className="text-[10px]">Guarde este comprobante para cualquier cambio</p>
          </div>
        </div>

        {/* Action Buttons - Screen only */}
        <div className="p-4 bg-zinc-100 border-t border-zinc-200 flex gap-2 print:hidden">
          <button
            onClick={() => {
              if (onNewSale) onNewSale();
              else onClose();
            }}
            className="flex-1 py-3 rounded-xl bg-zinc-200 hover:bg-zinc-300 text-zinc-800 font-bold text-xs uppercase tracking-wider transition-colors"
          >
            Nueva Venta
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-3 rounded-xl bg-[#f85626] hover:bg-[#e04517] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg shadow-[#f85626]/20 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Ticket</span>
          </button>
        </div>
      </div>
    </div>
  );
};

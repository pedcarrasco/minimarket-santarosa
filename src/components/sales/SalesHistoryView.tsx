import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Calendar,
  Filter,
  Eye,
  Printer,
  CreditCard,
  Banknote,
  ArrowRightLeft,
  X,
  Clock,
  DollarSign
} from 'lucide-react';
import { Sale } from '../../types';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { ReceiptModal } from '../pos/ReceiptModal';

export const SalesHistoryView: React.FC = () => {
  const { settings } = useSettings();
  const { error } = useNotification();

  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('all');

  // Detail Modal
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState<boolean>(false);

  const fetchSales = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (activeFilter !== 'all' && activeFilter !== 'custom') {
        params.filter = activeFilter;
      } else if (activeFilter === 'custom' && startDate && endDate) {
        params.start_date = startDate;
        params.end_date = endDate;
      }
      if (paymentMethod !== 'all') {
        params.payment_method = paymentMethod;
      }

      const data = await api.getSales(params);
      setSales(data);
    } catch (err: any) {
      error('Error al cargar ventas', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, [activeFilter, paymentMethod]);

  const handleApplyCustomDates = (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate) {
      fetchSales();
    }
  };

  const handleOpenDetail = async (saleId: number) => {
    try {
      setDetailLoading(true);
      const fullSale = await api.getSaleById(saleId);
      setSelectedSale(fullSale);
    } catch (err: any) {
      error('Error al cargar detalle', err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const totalSalesRevenue = sales.reduce((acc, s) => acc + s.total, 0);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header Info */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600" />
            Historial de Ventas y Comprobantes
          </h3>
          <p className="text-xs text-slate-400">
            Registro de todas las transacciones realizadas en el punto de venta
          </p>
        </div>

        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800/60 flex items-center gap-3">
          <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total en Filtro</span>
            <span className="text-base font-black font-mono text-blue-700 dark:text-blue-300">
              {formatCurrency(totalSalesRevenue, settings.currency_symbol)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Presets & Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Quick Date Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Todas' },
              { id: 'today', label: 'Hoy' },
              { id: 'yesterday', label: 'Ayer' },
              { id: 'last_7_days', label: 'Últimos 7 días' },
              { id: 'this_month', label: 'Este mes' },
              { id: 'custom', label: 'Rango personalizado' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeFilter === f.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Payment Method Filter */}
          <div className="w-full sm:w-56">
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todos los Medios de Pago</option>
              <option value="EFECTIVO">💵 Efectivo</option>
              <option value="TARJETA">💳 Tarjeta / Débito</option>
              <option value="TRANSFERENCIA">📲 Transferencia</option>
            </select>
          </div>
        </div>

        {/* Custom Range Inputs */}
        {activeFilter === 'custom' && (
          <form
            onSubmit={handleApplyCustomDates}
            className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Desde:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Hasta:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
            >
              Filtrar Rango
            </button>
          </form>
        )}
      </div>

      {/* Sales Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">N° Comprobante</th>
                <th className="py-3.5 px-4">Fecha y Hora</th>
                <th className="py-3.5 px-4">Cajero / Usuario</th>
                <th className="py-3.5 px-4">Medio de Pago</th>
                <th className="py-3.5 px-4 text-center">Artículos</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2" />
                    Cargando ventas...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-1">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        No hay ventas registradas
                      </p>
                      <p className="text-xs text-slate-400">
                        Las ventas aparecerán aquí.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                      #{sale.id}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {formatDate(sale.created_at)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {sale.user_name || sale.username || 'Cajero'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          sale.payment_method === 'EFECTIVO'
                            ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            : sale.payment_method === 'TARJETA'
                            ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                        }`}
                      >
                        {sale.payment_method === 'EFECTIVO' && <Banknote className="w-3 h-3" />}
                        {sale.payment_method === 'TARJETA' && <CreditCard className="w-3 h-3" />}
                        {sale.payment_method === 'TRANSFERENCIA' && <ArrowRightLeft className="w-3 h-3" />}
                        {sale.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold">
                      {sale.items_count || 1} ítems ({sale.total_units || 1} un.)
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                      {formatCurrency(sale.total, settings.currency_symbol)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenDetail(sale.id)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-blue-950/40 text-slate-700 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-400 font-semibold text-xs transition-colors inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Detalle</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Detail Modal */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
              <div>
                <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  Comprobante de Venta #{selectedSale.id}
                </h4>
                <p className="text-xs text-slate-500">{formatDate(selectedSale.created_at)}</p>
              </div>
              <button
                onClick={() => setSelectedSale(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-400 block">Atendido por:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedSale.cashier_name || selectedSale.cashier_username || 'Cajero'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Medio de Pago:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {selectedSale.payment_method}
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Artículos Comprados
                </h5>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                  {(selectedSale.items || []).map((item, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">
                          {item.quantity}x {item.product_name}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {formatCurrency(item.unit_price, settings.currency_symbol)} c/u
                        </p>
                      </div>
                      <span className="font-bold font-mono text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.subtotal, settings.currency_symbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Card */}
              <div className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between">
                <span className="text-xs uppercase font-bold text-slate-400">Total Venta</span>
                <span className="text-2xl font-black font-mono text-blue-400">
                  {formatCurrency(selectedSale.total, settings.currency_symbol)}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReceiptOpen(true)}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSale(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ticket Modal for re-printing */}
      {selectedSale && (
        <ReceiptModal
          isOpen={isReceiptOpen}
          sale={selectedSale}
          onClose={() => setIsReceiptOpen(false)}
        />
      )}
    </div>
  );
};

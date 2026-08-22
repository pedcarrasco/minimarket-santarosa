import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  ShoppingBag,
  Percent,
  Layers,
  Award
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { DetailedReportData } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency } from '../../utils/formatters';

export const ReportsView: React.FC = () => {
  const { settings } = useSettings();
  const [period, setPeriod] = useState<string>('month');
  const [data, setData] = useState<DetailedReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await api.getDetailedReports({ period });
      setData(res);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [period]);

  const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#f59e0b', '#8b5cf6'];

  const paymentChartData = (data?.paymentMethods || []).map((p) => ({
    name: p.payment_method,
    value: p.total,
    count: p.count,
  }));

  const topProductsChartData = (data?.topProducts || []).slice(0, 7).map((p) => ({
    name: p.product_name.length > 14 ? `${p.product_name.substring(0, 14)}...` : p.product_name,
    ventas: p.total_sales,
    ganancia: p.estimated_profit,
    cantidad: p.quantity_sold,
  }));

  const totalEstimatedProfit = (data?.topProducts || []).reduce(
    (acc, p) => acc + (p.estimated_profit || 0),
    0
  );

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header & Period Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Reportes y Rendimiento Comercial
          </h3>
          <p className="text-xs text-slate-400">
            Análisis financiero, márgenes de ganancia y canales de venta
          </p>
        </div>

        {/* Period toggle */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
          {[
            { id: 'today', label: 'Hoy' },
            { id: 'week', label: 'Esta Semana' },
            { id: 'month', label: 'Este Mes' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                period === p.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Ventas Brutas
          </span>
          <h4 className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100 mt-2">
            {formatCurrency(data?.summary.gross_sales || 0, settings.currency_symbol)}
          </h4>
          <p className="text-xs text-slate-500 mt-1">
            {data?.summary.total_orders || 0} órdenes completadas
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Ganancia Bruta Estimada
          </span>
          <h4 className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400 mt-2">
            +{formatCurrency(totalEstimatedProfit, settings.currency_symbol)}
          </h4>
          <p className="text-xs text-slate-500 mt-1">Margen sobre costo de adquisición</p>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Ticket Promedio por Venta
          </span>
          <h4 className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-2">
            {formatCurrency(data?.summary.avg_ticket || 0, settings.currency_symbol)}
          </h4>
          <p className="text-xs text-slate-500 mt-1">Promedio por cada cliente atendido</p>
        </div>
      </div>

      {/* Charts: Sales by Payment Method & Top Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Payment Methods Breakdown */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600" />
            Distribución por Método de Pago
          </h4>
          <p className="text-xs text-slate-400 mb-4">Monto recaudado por canal</p>

          <div className="h-64 w-full flex items-center justify-center">
            {paymentChartData.length === 0 ? (
              <div className="text-center p-4">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No hay datos para mostrar</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Los reportes aparecerán cuando existan ventas.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {paymentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(Number(val), settings.currency_symbol), 'Monto']}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Products Revenue vs Profit */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            Ventas y Ganancias por Producto
          </h4>
          <p className="text-xs text-slate-400 mb-4">Comparativa de ingresos y margen neto</p>

          <div className="h-64 w-full flex items-center justify-center">
            {topProductsChartData.length === 0 ? (
              <div className="text-center p-4">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No hay datos para mostrar</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Los reportes aparecerán cuando existan ventas.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProductsChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" opacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(val: any, name: any) => [
                      formatCurrency(Number(val), settings.currency_symbol),
                      name === 'ventas' ? 'Venta Total' : 'Ganancia Neta',
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="ventas" fill="#2563eb" radius={[4, 4, 0, 0]} name="Ventas" />
                  <Bar dataKey="ganancia" fill="#0284c7" radius={[4, 4, 0, 0]} name="Ganancia" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top Products Detailed Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Ranking de Productos Vendidos en el Periodo
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4 text-center">Unidades Vendidas</th>
                <th className="py-3 px-4 text-right">Recaudación</th>
                <th className="py-3 px-4 text-right">Costo Estimado</th>
                <th className="py-3 px-4 text-right">Margen Estimado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {(data?.topProducts || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No hay datos para mostrar</p>
                      <p className="text-[11px] text-slate-400">Los reportes aparecerán cuando existan ventas.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                (data?.topProducts || []).map((prod, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                      {prod.product_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{prod.barcode || '-'}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      {prod.quantity_sold} un.
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {formatCurrency(prod.total_sales, settings.currency_symbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500">
                      {formatCurrency(prod.estimated_cost, settings.currency_symbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      +{formatCurrency(prod.estimated_profit, settings.currency_symbol)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

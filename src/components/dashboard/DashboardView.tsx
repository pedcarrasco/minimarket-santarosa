import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  Package,
  AlertTriangle,
  PackageX,
  ShoppingCart,
  PlusCircle,
  ArrowUpRight,
  RefreshCw,
  Tag,
  BarChart2
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import { DashboardStats, NavigationTab } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

interface DashboardViewProps {
  onNavigate: (tab: NavigationTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { settings } = useSettings();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3 text-zinc-400">
          <div className="animate-spin w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full" />
          <p className="text-xs font-semibold">Cargando indicadores del negocio...</p>
        </div>
      </div>
    );
  }

  const todayTotal = stats?.today.total || 0;
  const todayCount = stats?.today.count || 0;
  const monthTotal = stats?.month.total || 0;
  const monthCount = stats?.month.count || 0;
  const totalProducts = stats?.products.total || 0;
  const lowStockCount = stats?.products.low_stock || 0;
  const outOfStockCount = stats?.products.out_of_stock || 0;
  const inventoryValue = stats?.products.inventory_value || 0;

  const chartData = (stats?.last7Days || []).map((d) => ({
    name: formatShortDate(d.date),
    ventas: d.total,
    transacciones: d.count,
  }));

  const topProductsData = (stats?.topProducts || []).map((p) => ({
    name: p.product_name.length > 16 ? `${p.product_name.substring(0, 16)}...` : p.product_name,
    unidades: p.total_quantity,
    monto: p.total_revenue,
  }));

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Quick Action Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 rounded-3xl p-6 text-white border border-slate-800 shadow-sm">
        <div className="space-y-1">
          <span className="text-xs uppercase tracking-widest font-bold text-blue-400 font-mono">
            Resumen General de Operaciones
          </span>
          <h2 className="text-2xl font-black tracking-tight text-white">
            {settings.business_name || 'Terminal Minimarket'}
          </h2>
          <p className="text-xs text-slate-400 max-w-lg">
            Monitorea las ventas en tiempo real, controla las existencias críticas y mantén tu negocio funcionando con equilibrio operativo.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            id="dashboard-goto-pos"
            onClick={() => onNavigate('pos')}
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-bold text-xs flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-102 active:scale-98"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Terminal de Ventas (POS)</span>
          </button>
          <button
            id="dashboard-goto-new-product"
            onClick={() => onNavigate('products')}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs flex items-center gap-2 border border-slate-700 transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-blue-400" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas Hoy */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ventas de Hoy
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight font-mono">
              {formatCurrency(todayTotal, settings.currency_symbol)}
            </h3>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span className="font-semibold text-blue-600 dark:text-blue-400">{todayCount}</span> ventas registradas hoy
            </p>
          </div>
        </div>

        {/* Ventas del Mes */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ventas del Mes
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight font-mono">
              {formatCurrency(monthTotal, settings.currency_symbol)}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">{monthCount}</span> transacciones acumuladas
            </p>
          </div>
        </div>

        {/* Total Productos e Inventario */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Catálogo
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {totalProducts} <span className="text-sm font-normal text-slate-500">ítems</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              Valor estimado: {formatCurrency(inventoryValue, settings.currency_symbol)}
            </p>
          </div>
        </div>

        {/* Alertas de Stock Crítico */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Stock Crítico
            </span>
            <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-2xl font-black text-orange-600 dark:text-orange-400 tracking-tight">
              {lowStockCount + outOfStockCount}
            </h3>
            <span className="text-xs text-slate-500">
              ({outOfStockCount} sin stock, {lowStockCount} bajo)
            </span>
          </div>
          <button
            onClick={() => onNavigate('inventory')}
            className="text-xs text-orange-600 dark:text-orange-400 font-semibold hover:underline mt-1 flex items-center gap-1"
          >
            Revisar inventario <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Charts Section: 7-Days Sales & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7 Days Sales Trend */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                Ventas de los Últimos 7 Días
              </h4>
              <p className="text-xs text-slate-400">Monto total vendido por jornada</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value), settings.currency_symbol), 'Ventas']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ventas"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorSales)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products Bar Chart */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-blue-600" />
                Productos Más Vendidos
              </h4>
              <p className="text-xs text-slate-400">Ranking por unidades vendidas</p>
            </div>
          </div>

          <div className="h-64 w-full">
            {topProductsData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No hay datos para mostrar</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Los gráficos e indicadores aparecerán cuando existan ventas.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProductsData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" opacity={0.6} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(val: any) => [`${val} unidades`, 'Cantidad']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '12px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="unidades" fill="#3b82f6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Table Section */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              Productos con Bajo Stock o Agotados
            </h4>
            <p className="text-xs text-slate-400">Artículos que requieren reposición inmediata</p>
          </div>

          <button
            onClick={() => onNavigate('inventory')}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Ver inventario completo <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4 text-center">Stock Actual</th>
                <th className="py-3 px-4 text-center">Mínimo</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {(stats?.lowStockProducts || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    ✅ Todos los productos tienen existencias por sobre su nivel mínimo.
                  </td>
                </tr>
              ) : (
                (stats?.lowStockProducts || []).map((prod) => {
                  const isZero = prod.stock <= 0;
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">
                        {prod.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">{prod.barcode}</td>
                      <td className="py-3 px-4 text-slate-500">{prod.category_name || '-'}</td>
                      <td className="py-3 px-4 text-center font-bold font-mono">
                        <span className={isZero ? 'text-rose-600' : 'text-orange-600'}>
                          {prod.stock}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-500">
                        {prod.minimum_stock}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold border ${
                            isZero
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-900'
                              : 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300 border-orange-200 dark:border-orange-900'
                          }`}
                        >
                          {isZero ? '🔴 Sin stock' : '⚠️ Bajo stock'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onNavigate('inventory')}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition-colors border border-slate-200 dark:border-slate-700"
                        >
                          Ajustar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

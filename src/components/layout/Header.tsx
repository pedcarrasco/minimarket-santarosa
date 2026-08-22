import React, { useState, useEffect } from 'react';
import {
  Home,
  DollarSign,
  LayoutGrid,
  BarChart3,
  Briefcase,
  Users,
  Database,
  Check,
  ChevronDown,
  X,
  Printer
} from 'lucide-react';
import { NavigationTab } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';

interface HeaderProps {
  currentTab?: NavigationTab;
  activeTab?: NavigationTab;
  onOpenMobileMenu?: () => void;
  onMenuToggle?: () => void;
  onNavigate?: (tab: NavigationTab) => void;
  onOpenPos?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  activeTab,
  onNavigate,
  onOpenPos,
}) => {
  const selectedTab = activeTab || currentTab || 'pos';
  const handleNav = (tab: NavigationTab) => {
    if (onNavigate) onNavigate(tab);
    else if (onOpenPos && tab === 'pos') onOpenPos();
  };

  const { settings } = useSettings();
  const { user } = useAuth();
  const [isCloseBoxModalOpen, setIsCloseBoxModalOpen] = useState(false);
  const [dailyStats, setDailyStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Load today's cash stats for Cerrar Caja
  const handleOpenCloseBox = async () => {
    setIsCloseBoxModalOpen(true);
    try {
      setLoadingStats(true);
      const res = await api.getDashboardStats();
      setDailyStats(res);
    } catch (e) {
      // stats error fallback
    } finally {
      setLoadingStats(false);
    }
  };

  const navButtons: Array<{
    tab: NavigationTab;
    icon: React.ReactNode;
    title: string;
    colorClass: string;
    activeBorder: string;
  }> = [
    {
      tab: 'dashboard',
      icon: <Home className="w-5 h-5" />,
      title: 'Inicio / Dashboard',
      colorClass: 'text-white hover:text-white',
      activeBorder: 'border-white'
    },
    {
      tab: 'sales',
      icon: <span className="font-extrabold text-lg leading-none">$</span>,
      title: 'Ventas e Historial',
      colorClass: 'text-amber-400 hover:text-amber-300',
      activeBorder: 'border-amber-400'
    },
    {
      tab: 'products',
      icon: <LayoutGrid className="w-5 h-5" />,
      title: 'Catálogo de Productos',
      colorClass: 'text-teal-400 hover:text-teal-300',
      activeBorder: 'border-teal-400'
    },
    {
      tab: 'reports',
      icon: <BarChart3 className="w-5 h-5" />,
      title: 'Reportes y Estadísticas',
      colorClass: 'text-pink-400 hover:text-pink-300',
      activeBorder: 'border-pink-400'
    },
    {
      tab: 'inventory',
      icon: <Briefcase className="w-5 h-5" />,
      title: 'Control de Inventario',
      colorClass: 'text-yellow-400 hover:text-yellow-300',
      activeBorder: 'border-yellow-400'
    },
    {
      tab: 'categories',
      icon: <Database className="w-4 h-4" />,
      title: 'Categorías',
      colorClass: 'text-blue-400 hover:text-blue-300',
      activeBorder: 'border-blue-400'
    },
    {
      tab: 'users',
      icon: <Users className="w-4 h-4" />,
      title: 'Usuarios',
      colorClass: 'text-emerald-400 hover:text-emerald-300',
      activeBorder: 'border-emerald-400'
    }
  ];

  return (
    <>
      {/* Top Black / Dark Grey Navigation Bar matching reference photo */}
      <header className="h-12 bg-[#2d2e33] border-b border-[#232428] px-3 sm:px-4 flex items-center justify-between shrink-0 select-none shadow-md z-30">
        {/* Left: Colorful Icon Action Bar */}
        <div className="flex items-center gap-1 sm:gap-2">
          {navButtons.map((btn) => {
            const isActive = selectedTab === btn.tab;
            return (
              <button
                key={btn.tab}
                type="button"
                onClick={() => handleNav(btn.tab)}
                title={btn.title}
                className={`p-2 rounded-md transition-all flex items-center justify-center relative hover:bg-white/10 ${btn.colorClass} ${
                  isActive ? 'bg-white/15 ring-1 ring-white/30' : 'opacity-85 hover:opacity-100'
                }`}
              >
                {btn.icon}
                {isActive && (
                  <span className="absolute -bottom-1 w-2.5 h-0.5 bg-white rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: CERRAR CAJA & User Dropdown */}
        <div className="flex items-center gap-3">
          {/* CERRAR CAJA Button in Vibrant Green */}
          <button
            type="button"
            id="btn-cerrar-caja"
            onClick={handleOpenCloseBox}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#70be68] hover:bg-[#62aa5b] active:scale-98 text-white text-xs font-black tracking-wide shadow-xs transition-colors"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span className="uppercase">CERRAR CAJA</span>
          </button>

          {/* User / Business Name Menu */}
          <div className="flex items-center gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer px-2 py-1 rounded bg-[#232428]/60 border border-zinc-700/50">
            <span className="font-semibold text-[11px] truncate max-w-[160px]">
              {settings.business_name && settings.business_name !== 'EATS365 POS'
                ? settings.business_name
                : 'Admin Billares el conejo'}
            </span>
            <ChevronDown className="w-3 h-3 text-zinc-400" />
          </div>
        </div>
      </header>

      {/* Cerrar Caja Modal */}
      {isCloseBoxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden text-zinc-900 border border-zinc-200">
            <div className="bg-[#70be68] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 stroke-[3]" />
                <h3 className="font-black text-sm uppercase tracking-wide">Cierre de Caja del Día</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCloseBoxModalOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-black/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {loadingStats ? (
                <div className="py-8 text-center text-xs text-zinc-500 font-medium">
                  Calculando balance del turno...
                </div>
              ) : (
                <>
                  <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-600">Total Ventas Hoy:</span>
                      <span className="font-bold text-zinc-900">
                        {dailyStats?.today_sales_count || 0} operaciones
                      </span>
                    </div>
                    <div className="flex justify-between text-sm pt-1 border-t border-zinc-200">
                      <span className="font-bold text-zinc-700">Ingresos Totales:</span>
                      <span className="font-black text-[#2e7d32] text-base font-mono">
                        {formatCurrency(dailyStats?.today_sales || 0, settings.currency_symbol)}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        window.print();
                      }}
                      className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold text-xs rounded-lg border border-zinc-300 flex items-center justify-center gap-1.5"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Imprimir Reporte</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCloseBoxModalOpen(false)}
                      className="flex-1 py-2.5 bg-[#70be68] hover:bg-[#62aa5b] text-white font-black text-xs rounded-lg uppercase tracking-wide shadow-sm"
                    >
                      Confirmar Cierre
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};


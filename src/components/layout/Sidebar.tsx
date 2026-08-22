import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  PlusCircle,
  History,
  BarChart3,
  Tags,
  Users,
  Database,
  Store,
  ChevronRight,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { NavigationTab } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

interface SidebarProps {
  currentTab?: NavigationTab;
  activeTab?: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  isOpen: boolean;
  onCloseMobile?: () => void;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  activeTab,
  onTabChange,
  isOpen,
  onCloseMobile,
  onClose,
}) => {
  const selectedTab = activeTab || currentTab || 'pos';
  const handleClose = onClose || onCloseMobile || (() => {});
  const { user, isAdmin } = useAuth();
  const { settings } = useSettings();

  const menuItems: Array<{
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
    badge?: string;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Nueva Venta', icon: ShoppingCart, badge: 'POS' },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'products', label: 'Productos', icon: PlusCircle },
    { id: 'sales', label: 'Historial de Ventas', icon: History },
    { id: 'reports', label: 'Reportes', icon: BarChart3 },
    { id: 'categories', label: 'Categorías', icon: Tags },
    { id: 'users', label: 'Usuarios', icon: Users, adminOnly: true },
    { id: 'backup', label: 'Respaldos', icon: Database, adminOnly: true },
  ];

  const filteredMenuItems = menuItems.filter((item) => !item.adminOnly || isAdmin);

  const handleSelect = (tab: NavigationTab) => {
    onTabChange(tab);
    handleClose();
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 transition-opacity"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#2d2e33] text-slate-300 flex flex-col border-r border-[#232428] shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Store Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <Store className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <h1 className="text-white font-semibold text-base tracking-tight truncate">
                {settings.business_name || 'Minimarket v1'}
              </h1>
              <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse inline-block"></span>
                Terminal Activa
              </p>
            </div>
          </div>
        </div>

        {/* User Card */}
        <div className="mx-4 my-3 p-3 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-200">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <div className="flex items-center gap-1 mt-0.5">
              {user?.role === 'ADMINISTRADOR' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-300 bg-blue-950/80 px-1.5 py-0.5 rounded-md border border-blue-800/50">
                  <ShieldCheck className="w-2.5 h-2.5" /> Administrador
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded-md border border-amber-800/50">
                  <UserCheck className="w-2.5 h-2.5" /> Vendedor
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto custom-scrollbar">
          <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
            Módulos Principales
          </div>
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = selectedTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-nav-${item.id}`}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors group ${
                  isActive
                    ? 'bg-blue-600 text-white font-medium shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 transition-transform group-hover:scale-105 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-blue-950 text-blue-400 border border-blue-800/40'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="w-4 h-4 opacity-90" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Terminal Info Bottom Footer */}
        <div className="p-4 bg-slate-950/50 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono text-[11px] text-slate-500">Terminal Única</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Listo
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};

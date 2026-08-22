import React, { useState } from 'react';
import {
  Store,
  Lock,
  User,
  LogIn,
  Shield,
  Sparkles,
  Barcode,
  ShoppingBag
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const { settings } = useSettings();
  const { error, success } = useNotification();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    try {
      setLoading(true);
      await login(username.trim(), password.trim());
      success('Bienvenido', `Sesión iniciada correctamente.`);
    } catch (err: any) {
      error('Error al iniciar sesión', err.message || 'Credenciales incorrectas');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    try {
      setLoading(true);
      await login(u, p);
      success('Bienvenido', `Sesión iniciada como ${u}.`);
    } catch (err: any) {
      error('Error al iniciar sesión', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-slate-200 to-blue-100 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/30">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-blue-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
            <Store className="w-8 h-8 stroke-2" />
          </div>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {settings.business_name || 'Minimarket POS'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Sistema de Punto de Venta, Inventario y Lector de Códigos
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Usuario
            </label>
            <div className="relative">
              <input
                id="login-username-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin o vendedor"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            id="login-submit-button"
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-2xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all hover:scale-101 active:scale-99"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>INICIAR SESIÓN</span>
              </>
            )}
          </button>
        </form>

        {/* Demo Quick Access */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Acceso rápido de demostración:</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              id="demo-login-admin"
              onClick={() => handleQuickLogin('admin', 'admin123')}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-1 transition-all"
            >
              <div className="flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-bold">Administrador</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">admin / admin123</span>
            </button>

            <button
              type="button"
              id="demo-login-vendedor"
              onClick={() => handleQuickLogin('vendedor', 'vendedor123')}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-1 transition-all"
            >
              <div className="flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
                <span className="font-bold">Vendedor</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">vendedor / vendedor123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

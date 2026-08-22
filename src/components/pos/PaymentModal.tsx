import React, { useState, useEffect } from 'react';
import {
  Banknote,
  CreditCard,
  ArrowRightLeft,
  CheckCircle2,
  X,
  Calculator,
  Coins,
  DollarSign
} from 'lucide-react';
import { PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { useSettings } from '../../context/SettingsContext';

interface PaymentModalProps {
  total: number;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (paymentMethod: PaymentMethod, cashReceived: number) => Promise<void>;
  loading: boolean;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  total,
  isOpen,
  onClose,
  onConfirm,
  loading,
}) => {
  const { settings } = useSettings();
  const [method, setMethod] = useState<PaymentMethod>('EFECTIVO');
  const [cashReceived, setCashReceived] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setMethod('EFECTIVO');
      setCashReceived(String(Math.round(total)));
    }
  }, [isOpen, total]);

  if (!isOpen) return null;

  const cashNum = parseFloat(cashReceived) || 0;
  const change = Math.max(0, cashNum - total);
  const isCashInsufficient = method === 'EFECTIVO' && cashNum < total;

  const quickAmounts = [
    { label: 'Exacto', value: total },
    { label: '$1.000', value: 1000 },
    { label: '$2.000', value: 2000 },
    { label: '$5.000', value: 5000 },
    { label: '$10.000', value: 10000 },
    { label: '$20.000', value: 20000 },
    { label: '$50.000', value: 50000 },
  ].filter((q) => q.value >= total || q.label === 'Exacto');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCashInsufficient) return;
    await onConfirm(method, method === 'EFECTIVO' ? cashNum : total);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
      <div
        className="w-full max-w-lg bg-[#1f2228] text-white rounded-2xl shadow-2xl border border-zinc-700/80 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-[#181a1f]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#f85626]/20 text-[#f85626] flex items-center justify-center font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Finalizar y Cobrar Orden
              </h3>
              <p className="text-xs text-zinc-400">Seleccione el método de pago y calcule el cambio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Big Total Banner */}
          <div className="p-4 rounded-xl bg-[#141518] text-white flex items-center justify-between border border-zinc-800">
            <div>
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Total a Pagar
              </span>
              <p className="text-3xl font-black tracking-tight text-[#f85626] mt-0.5 font-mono">
                {formatCurrency(total, settings.currency_symbol)}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-mono font-medium">
              Venta Directa
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Método de Pago
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setMethod('EFECTIVO')}
                className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 font-bold text-xs transition-all ${
                  method === 'EFECTIVO'
                    ? 'border-[#f85626] bg-[#f85626]/10 text-white shadow-md'
                    : 'border-zinc-700/80 bg-[#2a2d35] hover:bg-zinc-700 text-zinc-300'
                }`}
              >
                <Banknote className="w-5 h-5 text-[#f85626]" />
                <span>Efectivo</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('TARJETA')}
                className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 font-bold text-xs transition-all ${
                  method === 'TARJETA'
                    ? 'border-[#f85626] bg-[#f85626]/10 text-white shadow-md'
                    : 'border-zinc-700/80 bg-[#2a2d35] hover:bg-zinc-700 text-zinc-300'
                }`}
              >
                <CreditCard className="w-5 h-5 text-sky-400" />
                <span>Tarjeta</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('TRANSFERENCIA')}
                className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 font-bold text-xs transition-all ${
                  method === 'TRANSFERENCIA'
                    ? 'border-[#f85626] bg-[#f85626]/10 text-white shadow-md'
                    : 'border-zinc-700/80 bg-[#2a2d35] hover:bg-zinc-700 text-zinc-300'
                }`}
              >
                <ArrowRightLeft className="w-5 h-5 text-emerald-400" />
                <span>Transferencia</span>
              </button>
            </div>
          </div>

          {/* Cash Handling Details */}
          {method === 'EFECTIVO' && (
            <div className="space-y-3 pt-2 border-t border-zinc-800">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Monto Recibido
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-[#f85626]">
                    {settings.currency_symbol}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder="0"
                    autoFocus
                    className="w-full pl-9 pr-4 py-2.5 bg-[#2a2d35] border border-zinc-700 rounded-xl text-lg font-bold text-white focus:outline-none focus:border-[#f85626] font-mono"
                  />
                </div>
              </div>

              {/* Quick Cash Buttons */}
              <div className="flex flex-wrap gap-1.5">
                {quickAmounts.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashReceived(String(q.value))}
                    className="px-2.5 py-1 rounded-lg bg-[#2a2d35] hover:bg-zinc-700 text-xs font-mono font-bold text-zinc-300 hover:text-white transition-colors border border-zinc-700"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Change / Vuelto Card */}
              <div
                className={`p-3.5 rounded-xl flex items-center justify-between border ${
                  isCashInsufficient
                    ? 'bg-rose-950/40 border-rose-800 text-rose-300'
                    : 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Coins className="w-5 h-5" />
                  <div>
                    <span className="text-[11px] font-medium block text-zinc-300">
                      {isCashInsufficient ? 'Falta dinero' : 'Vuelto / Cambio a entregar'}
                    </span>
                    <span className="text-xl font-black font-mono">
                      {isCashInsufficient
                        ? formatCurrency(total - cashNum, settings.currency_symbol)
                        : formatCurrency(change, settings.currency_symbol)}
                    </span>
                  </div>
                </div>
                {!isCashInsufficient && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-900/60 px-2 py-1 rounded-lg border border-emerald-700/60">
                    Listo para entregar
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || isCashInsufficient}
              className={`flex-1 py-3 px-4 rounded-xl text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all ${
                isCashInsufficient
                  ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                  : 'bg-[#f85626] hover:bg-[#e04517] shadow-[#f85626]/30 active:scale-99'
              }`}
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar Venta</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

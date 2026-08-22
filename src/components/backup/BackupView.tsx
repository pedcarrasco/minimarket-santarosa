import React, { useState } from 'react';
import {
  Database,
  Download,
  Upload,
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  FileCode,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';

export const BackupView: React.FC = () => {
  const { success, error, warning } = useNotification();
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Download SQLite File
  const handleDownloadSQLite = async () => {
    try {
      setDownloading(true);
      await api.downloadSqliteBackup();
      success('Descarga iniciada', 'El archivo de base de datos SQLite se ha descargado.');
    } catch (err: any) {
      error('Error al descargar', err.message);
    } finally {
      setDownloading(false);
    }
  };

  // Download JSON Backup
  const handleDownloadJSON = async () => {
    try {
      setDownloading(true);
      await api.downloadJsonBackup();
      success('Respaldo JSON listo', 'Se descargó el archivo con toda la información.');
    } catch (err: any) {
      error('Error al exportar', err.message);
    } finally {
      setDownloading(false);
    }
  };

  // Restore JSON Backup
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setUploading(true);
        const jsonContent = JSON.parse(event.target?.result as string);
        const res = await api.restoreJsonBackup(jsonContent);
        success('Respaldo restaurado con éxito', res.message || 'Datos importados correctamente.');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err: any) {
        error('Error al restaurar', err.message || 'El archivo no tiene el formato correcto.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Database className="w-5 h-5 text-blue-600" />
          Copias de Seguridad y Respaldos
        </h3>
        <p className="text-xs text-slate-400">
          Proteja la información de su almacén generando copias de seguridad periódicas de productos, ventas y configuración
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Exportar Respaldo
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Descargue una copia completa de toda la información (productos, categorías, usuarios, ventas y configuraciones).
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={handleDownloadJSON}
              disabled={downloading}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all hover:scale-101"
            >
              <FileCode className="w-4 h-4" />
              <span>Descargar Respaldo JSON (Recomendado)</span>
            </button>

            <button
              onClick={handleDownloadSQLite}
              disabled={downloading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <HardDrive className="w-4 h-4" />
              <span>Descargar Base de Datos .SQLite</span>
            </button>
          </div>
        </div>

        {/* Import / Restore Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Restaurar Respaldo
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Cargue un archivo de respaldo JSON generado previamente para recuperar todos los datos.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-700/20 transition-all hover:scale-101 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Restaurando...' : 'Seleccionar Archivo JSON...'}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>

            <p className="text-[11px] text-slate-400 text-center mt-2 flex items-center justify-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              La restauración reemplazará los datos actuales
            </p>
          </div>
        </div>
      </div>

      {/* Security notice */}
      <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <strong className="text-slate-900 dark:text-slate-100 font-semibold block mb-0.5">
            Almacenamiento Local Seguro
          </strong>
          Todos los datos de productos, inventario y ventas residen de forma segura en la base de datos local SQLite. No requiere conexión continua a servicios en la nube externos.
        </div>
      </div>
    </div>
  );
};

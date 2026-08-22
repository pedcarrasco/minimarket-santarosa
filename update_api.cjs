const fs = require('fs'); 
const code = `import { User, Product, Category, Sale, Settings, DashboardStats, DetailedReportData } from '../types'; 
const STORAGE_KEYS = { PRODUCTS: 'minimarket_products', CATEGORIES: 'minimarket_categories', SALES: 'minimarket_sales', USERS: 'minimarket_users', SETTINGS: 'minimarket_settings', TOKEN: 'pos_token', USER: 'pos_user' }; 
const initialCategories = [ { id: 1, name: 'Bebidas y Jugos', description: 'Gaseosas, jugos y aguas' }, { id: 2, name: 'Abarrotes', description: 'Arroz, fideos, aceite, etc.' }, { id: 3, name: 'Snacks y Dulces', description: 'Galletas, papas fritas y chocolates' } ]; 
const initialProducts = [ { id: 1, code: '7801234567890', name: 'Coca Cola 1.5L', category_id: 1, price: 2000, stock: 50, cost: 1500, status: 'active' }, { id: 2, code: '7809876543210', name: 'Arroz Grado 1 1kg', category_id: 2, price: 1300, stock: 30, cost: 950, status: 'active' }, { id: 3, code: '7801112223334', name: 'Galletas Trit¢n', category_id: 3, price: 750, stock: 40, cost: 500, status: 'active' } ]; 
const initialUser = { id: 1, username: 'admin', name: 'Administrador', role: 'admin', status: 'active' }; 
const initialSettings = { store_name: 'Minimarket Santa Rosa', address: 'Local Principal', phone: '+56900000000', receipt_footer: '­Gracias por su compra!' }; 
function initStorage() { if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories)); if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initialProducts)); if (!localStorage.getItem(STORAGE_KEYS.SALES)) localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify([])); if (!localStorage.getItem(STORAGE_KEYS.USERS)) localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([initialUser])); if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialSettings)); } 
initStorage(); 
export const api = { 
  updateSettings: async (settings) => { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings)); return { message: 'Configuraci¢n actualizada' }; }, 
  exportSqliteUrl: () => '#', 
  exportJsonUrl: () => '#', 
  downloadJsonBackup: async () => { const data = { products: localStorage.getItem(STORAGE_KEYS.PRODUCTS), categories: localStorage.getItem(STORAGE_KEYS.CATEGORIES), sales: localStorage.getItem(STORAGE_KEYS.SALES) }; const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = window.URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = \`minimarket_backup_\${new Date().toISOString().split('T')[0]}.json\`; a.click(); window.URL.revokeObjectURL(url); }, 
  downloadSqliteBackup: async () => { alert('SQLite no est  disponible en modo est tico web, usa respaldo JSON.'); }, 
  restoreJsonBackup: async (data) => { if (data.products) localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(data.products)); if (data.categories) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(data.categories)); if (data.sales) localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(data.sales)); return { message: 'Respaldo restaurado con ‚xito' }; }, 
}; 
`; 
fs.writeFileSync('src/services/api.ts', code); 

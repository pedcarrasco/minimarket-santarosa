import { User, Product, Category, Sale, Settings, DashboardStats, DetailedReportData } from '../types';

const STORAGE_KEYS = {
  PRODUCTS: 'minimarket_products',
  CATEGORIES: 'minimarket_categories',
  SALES: 'minimarket_sales',
  USERS: 'minimarket_users',
  SETTINGS: 'minimarket_settings',
  TOKEN: 'pos_token',
  USER: 'pos_user'
};

const initialCategories = [
  { id: 1, name: 'Bebidas y Jugos', description: 'Gaseosas, jugos y aguas' },
  { id: 2, name: 'Abarrotes', description: 'Arroz, fideos, aceite, etc.' },
  { id: 3, name: 'Snacks y Dulces', description: 'Galletas, papas fritas y chocolates' }
];

const initialProducts = [
  { id: 1, code: '7801234567890', name: 'Coca Cola 1.5L', category_id: 1, price: 2000, stock: 50, cost: 1500, status: 'active' },
  { id: 2, code: '7809876543210', name: 'Arroz Grado 1 1kg', category_id: 2, price: 1300, stock: 30, cost: 950, status: 'active' },
  { id: 3, code: '7801112223334', name: 'Galletas Tritón', category_id: 3, price: 750, stock: 40, cost: 500, status: 'active' }
];

const initialUser = { id: 1, username: 'admin', name: 'Administrador', role: 'admin', status: 'active' };

const initialSettings = {
  store_name: 'Minimarket Santa Rosa',
  address: 'Local Principal',
  phone: '+56900000000',
  receipt_footer: '¡Gracias por su compra!'
};

function initStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
  if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initialProducts));
  if (!localStorage.getItem(STORAGE_KEYS.SALES)) localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify([]));
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([initialUser]));
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(initialSettings));
}

initStorage();

export async function login(c: any) {
  initStorage();
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  const user = users.find((u: any) => u.username === c.username) || initialUser;
  localStorage.setItem(STORAGE_KEYS.TOKEN, 'local-mock-token');
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  return { token: 'local-mock-token', user, message: 'Login exitoso' };
}

export async function getMe() {
  initStorage();
  return { user: JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || JSON.stringify(initialUser)) };
}

export async function getProducts(p?: any) {
  initStorage();
  let prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  if (p?.search) {
    const s = p.search.toLowerCase();
    prods = prods.filter((x: any) => x.name.toLowerCase().includes(s) || x.code.toLowerCase().includes(s));
  }
  if (p?.category_id) {
    prods = prods.filter((x: any) => Number(x.category_id) === Number(p.category_id));
  }
  if (p?.status) {
    prods = prods.filter((x: any) => x.status === p.status);
  }
  return prods;
}

export async function getProductByBarcode(code: string) {
  const prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  const p = prods.find((x: any) => x.code === code);
  if (!p) throw new Error('Producto no encontrado');
  return p;
}

export async function createProduct(prod: any) {
  const prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  const np = { id: Date.now(), code: prod.code || '', name: prod.name || '', category_id: prod.category_id || 1, price: prod.price || 0, cost: prod.cost || 0, stock: prod.stock || 0, status: prod.status || 'active', ...prod };
  prods.push(np);
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
  return { message: 'Creado' };
}

export async function updateProduct(id: number, prod: any) {
  let prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  prods = prods.map((x: any) => x.id === id ? { ...x, ...prod } : x);
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
  return { message: 'Actualizado' };
}

export async function adjustStock(id: number, d: any) {
  let prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  prods = prods.map((x: any) => x.id === id ? { ...x, stock: Math.max(0, d.newStock !== undefined ? d.newStock : x.stock + (d.adjustment || 0)) } : x);
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
  return { message: 'Stock ajustado' };
}

export async function deleteProduct(id: number) {
  let prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  prods = prods.filter((x: any) => x.id !== id);
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
  return { message: 'Eliminado' };
}

export async function getCategories() {
  initStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
}

export async function createCategory(d: any) {
  const cats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
  cats.push({ id: Date.now(), ...d });
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  return { message: 'Creada' };
}

export async function updateCategory(id: number, d: any) {
  let cats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
  cats = cats.map((x: any) => x.id === id ? { ...x, ...d } : x);
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  return { message: 'Actualizada' };
}

export async function deleteCategory(id: number) {
  let cats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '[]');
  cats = cats.filter((x: any) => x.id !== id);
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  return { message: 'Eliminada' };
}

export async function createSale(sd: any) {
  const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]');
  const total = sd.items.reduce((acc: number, i: any) => acc + (i.quantity * i.unit_price), 0);
  const ns = { id: Date.now(), total, payment_method: sd.payment_method, cash_received: sd.cash_received, created_at: new Date().toISOString(), items: sd.items, user_id: 1 };
  sales.push(ns);
  localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
  let prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  for (const i of sd.items) {
    prods = prods.map((x: any) => x.id === i.product_id ? { ...x, stock: Math.max(0, x.stock - i.quantity) } : x);
  }
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(prods));
  return { message: 'Venta exitosa', sale: ns };
}

export async function getSales() {
  initStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]');
}

export async function getSaleById(id: number) {
  const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]');
  const s = sales.find((x: any) => x.id === id);
  if (!s) throw new Error('No encontrada');
  return s;
}

export async function getDashboardStats() {
  const prods = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
  const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]');
  return {
    total_revenue: sales.reduce((a: number, b: any) => a + b.total, 0),
    total_products: prods.length,
    low_stock_count: prods.filter((x: any) => x.stock <= 5).length,
    total_sales: sales.length,
    recent_sales: sales.slice(-5).reverse()
  };
}

export async function getDetailedReports() {
  const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || '[]');
  return {
    total_sales_count: sales.length,
    total_revenue: sales.reduce((a: number, b: any) => a + b.total, 0),
    sales_by_payment_method: [],
    top_products: []
  };
}

export async function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
}

export async function createUser(u: any) {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  users.push({ id: Date.now(), ...u, status: 'active' });
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  return { message: 'Usuario creado' };
}

export async function updateUser(id: number, u: any) {
  let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  users = users.map((x: any) => x.id === id ? { ...x, ...u } : x);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  return { message: 'Usuario actualizado' };
}

export async function deleteUser(id: number) {
  let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  users = users.filter((x: any) => x.id !== id);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  return { message: 'Usuario eliminado' };
}

export async function getSettings() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || JSON.stringify(initialSettings));
}

export async function updateSettings(s: any) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  return { message: 'Actualizado' };
}

export function exportSqliteUrl() { return '#'; }
export function exportJsonUrl() { return '#'; }

export async function downloadJsonBackup() {
  const data = {
    products: localStorage.getItem(STORAGE_KEYS.PRODUCTS),
    categories: localStorage.getItem(STORAGE_KEYS.CATEGORIES),
    sales: localStorage.getItem(STORAGE_KEYS.SALES)
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `minimarket_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  window.URL.revokeObjectURL(url);
}

export async function downloadSqliteBackup() {
  alert('SQLite no disponible en web.');
}

export async function restoreJsonBackup(d: any) {
  if (d.products) localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(d.products));
  if (d.categories) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(d.categories));
  if (d.sales) localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(d.sales));
  return { message: 'Restaurado' };
}

export const api = {
  login, getMe, getProducts, getProductByBarcode, createProduct, updateProduct, adjustStock,
  deleteProduct, getCategories, createCategory, updateCategory, deleteCategory, getSaleById,
  getSales, createSale, getDashboardStats, getDetailedReports, getUsers, createUser,
  updateUser, deleteUser, getSettings, updateSettings, exportSqliteUrl, exportJsonUrl,
  downloadJsonBackup, downloadSqliteBackup, restoreJsonBackup
};

export default api;

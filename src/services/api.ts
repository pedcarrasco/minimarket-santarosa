import {
  User,
  Product,
  Category,
  Sale,
  Settings,
  DashboardStats,
  DetailedReportData
} from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('pos_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Error ${response.status}: ${response.statusText}`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (credentials: { username: string; password: string }) =>
    request<{ token: string; user: User; message: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  getMe: () => request<{ user: User }>('/auth/me'),

  // Products
  getProducts: (params?: { search?: string; category_id?: number | string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category_id) query.append('category_id', String(params.category_id));
    if (params?.status) query.append('status', params.status);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<Product[]>(`/products${queryString}`);
  },
  getProductByBarcode: (barcode: string) =>
    request<Product>(`/products/barcode/${encodeURIComponent(barcode)}`),
  createProduct: (product: Partial<Product>) =>
    request<{ message: string }>('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),
  updateProduct: (id: number, product: Partial<Product>) =>
    request<{ message: string }>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),
  adjustStock: (id: number, data: { adjustment?: number; newStock?: number }) =>
    request<{ message: string }>(`/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: number) =>
    request<{ message: string }>(`/products/${id}`, {
      method: 'DELETE',
    }),

  // Categories
  getCategories: () => request<Category[]>('/categories'),
  createCategory: (data: { name: string; description?: string }) =>
    request<{ message: string }>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCategory: (id: number, data: { name: string; description?: string }) =>
    request<{ message: string }>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteCategory: (id: number, force: boolean = false) =>
    request<{ message: string; hasProducts?: boolean; productCount?: number }>(
      `/categories/${id}?force=${force}`,
      { method: 'DELETE' }
    ),

  // Sales (POS)
  createSale: (saleData: {
    items: Array<{ product_id: number; quantity: number; unit_price: number }>;
    payment_method: string;
    cash_received?: number;
  }) =>
    request<{ message: string; sale: Sale }>('/sales', {
      method: 'POST',
      body: JSON.stringify(saleData),
    }),
  getSales: (params?: {
    filter?: string;
    start_date?: string;
    end_date?: string;
    payment_method?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.filter) query.append('filter', params.filter);
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);
    if (params?.payment_method) query.append('payment_method', params.payment_method);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<Sale[]>(`/sales${queryString}`);
  },
  getSaleById: (id: number) => request<Sale>(`/sales/${id}`),

  // Reports
  getDashboardStats: () => request<DashboardStats>('/reports/dashboard'),
  getDetailedReports: (params?: { period?: string; start_date?: string; end_date?: string }) => {
    const query = new URLSearchParams();
    if (params?.period) query.append('period', params.period);
    if (params?.start_date) query.append('start_date', params.start_date);
    if (params?.end_date) query.append('end_date', params.end_date);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request<DetailedReportData>(`/reports/detailed${queryString}`);
  },

  // Users
  getUsers: () => request<User[]>('/users'),
  createUser: (user: Partial<User> & { password?: string }) =>
    request<{ message: string }>('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
  updateUser: (id: number, user: Partial<User> & { password?: string }) =>
    request<{ message: string }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(user),
    }),
  deleteUser: (id: number) =>
    request<{ message: string }>(`/users/${id}`, {
      method: 'DELETE',
    }),

  // Settings
  getSettings: () => request<Settings>('/settings'),
  updateSettings: (settings: Settings) =>
    request<{ message: string }>('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  // Backups
  exportSqliteUrl: () => `${API_BASE}/backup/sqlite?token=${localStorage.getItem('pos_token') || ''}`,
  exportJsonUrl: () => `${API_BASE}/backup/json?token=${localStorage.getItem('pos_token') || ''}`,
  downloadJsonBackup: async () => {
    const headers = getAuthHeader();
    const res = await fetch(`${API_BASE}/backup/json`, { headers });
    if (!res.ok) throw new Error('Error al descargar respaldo');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minimarket_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  },
  downloadSqliteBackup: async () => {
    const headers = getAuthHeader();
    const res = await fetch(`${API_BASE}/backup/sqlite`, { headers });
    if (!res.ok) throw new Error('Error al descargar archivo SQLite');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minimarket_backup_${new Date().toISOString().split('T')[0]}.sqlite`;
    a.click();
    window.URL.revokeObjectURL(url);
  },
  restoreJsonBackup: (data: any) =>
    request<{ message: string }>('/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ data }),
    }),
};

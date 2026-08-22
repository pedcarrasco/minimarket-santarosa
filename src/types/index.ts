export type UserRole = 'ADMINISTRADOR' | 'VENDEDOR';

export interface User {
  id: number;
  username: string;
  name?: string;
  full_name: string;
  role: UserRole;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  products_count?: number;
  created_at?: string;
}

export interface Product {
  id: number;
  barcode: string;
  name: string;
  description?: string;
  image_url?: string;
  category_id?: number | null;
  category_name?: string;
  purchase_price: number;
  sale_price: number;
  stock: number;
  minimum_stock: number;
  created_at?: string;
  updated_at?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
  subtotal: number;
  notes?: string;
  discount_percent?: number;
}

export type PaymentMethod = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';

export interface SaleItem {
  id?: number;
  sale_id?: number;
  product_id: number;
  product_name: string;
  barcode?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  category_name?: string;
}

export interface Sale {
  id: number;
  user_id: number;
  total: number;
  payment_method: PaymentMethod;
  cash_received: number;
  cash_change: number;
  created_at: string;
  user_name?: string;
  username?: string;
  cashier_name?: string;
  items_count?: number;
  total_units?: number;
  items?: SaleItem[];
}

export interface Settings {
  id?: number;
  business_name: string;
  business_rut?: string;
  business_phone?: string;
  business_address?: string;
  tax_id?: string;
  phone?: string;
  address?: string;
  currency_symbol: string;
  default_min_stock: number;
  receipt_footer: string;
}

export interface DashboardStats {
  today: {
    total: number;
    count: number;
  };
  month: {
    total: number;
    count: number;
  };
  products: {
    total: number;
    total_units: number;
    out_of_stock: number;
    low_stock: number;
    inventory_cost: number;
    inventory_value: number;
  };
  lowStockProducts: Product[];
  last7Days: Array<{
    date: string;
    total: number;
    count: number;
  }>;
  topProducts: Array<{
    product_id: number;
    product_name: string;
    barcode: string;
    total_quantity: number;
    total_revenue: number;
  }>;
}

export interface DetailedReportData {
  summary: {
    total_orders: number;
    gross_sales: number;
    avg_ticket: number;
  };
  paymentMethods: Array<{
    payment_method: PaymentMethod;
    count: number;
    total: number;
  }>;
  topProducts: Array<{
    product_name: string;
    barcode: string;
    quantity_sold: number;
    total_sales: number;
    estimated_cost: number;
    estimated_profit: number;
  }>;
}

export type NavigationTab =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'products'
  | 'sales'
  | 'reports'
  | 'categories'
  | 'users'
  | 'backup';

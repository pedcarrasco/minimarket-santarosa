import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDatabase } from './server/db/database.js';
import { authenticateToken, requireAdmin } from './server/middleware/authMiddleware.js';
import { login, getCurrentUser } from './server/controllers/authController.js';
import {
  getProducts,
  getProductByBarcode,
  createProduct,
  updateProduct,
  adjustProductStock,
  deleteProduct
} from './server/controllers/productController.js';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from './server/controllers/categoryController.js';
import {
  createSale,
  getSales,
  getSaleById
} from './server/controllers/saleController.js';
import {
  getDashboardStats,
  getDetailedReports
} from './server/controllers/reportController.js';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser
} from './server/controllers/userController.js';
import {
  getSettings,
  updateSettings
} from './server/controllers/settingController.js';
import {
  exportSqliteBackup,
  exportJsonBackup,
  restoreJsonBackup
} from './server/controllers/backupController.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize SQLite database and tables
  await getDatabase();
  console.log('✅ SQLite Database ready and tables initialized');

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // --- API ROUTES ---
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Auth
  app.post('/api/auth/login', login);
  app.get('/api/auth/me', authenticateToken as any, getCurrentUser as any);

  // Products
  app.get('/api/products', authenticateToken as any, getProducts as any);
  app.get('/api/products/barcode/:barcode', authenticateToken as any, getProductByBarcode as any);
  app.post('/api/products', authenticateToken as any, createProduct as any);
  app.put('/api/products/:id', authenticateToken as any, updateProduct as any);
  app.patch('/api/products/:id/stock', authenticateToken as any, adjustProductStock as any);
  app.delete('/api/products/:id', authenticateToken as any, deleteProduct as any);

  // Categories
  app.get('/api/categories', authenticateToken as any, getCategories as any);
  app.post('/api/categories', authenticateToken as any, createCategory as any);
  app.put('/api/categories/:id', authenticateToken as any, updateCategory as any);
  app.delete('/api/categories/:id', authenticateToken as any, deleteCategory as any);

  // Sales (POS)
  app.post('/api/sales', authenticateToken as any, createSale as any);
  app.get('/api/sales', authenticateToken as any, getSales as any);
  app.get('/api/sales/:id', authenticateToken as any, getSaleById as any);

  // Reports & Dashboard
  app.get('/api/reports/dashboard', authenticateToken as any, getDashboardStats as any);
  app.get('/api/reports/detailed', authenticateToken as any, getDetailedReports as any);

  // Users (Admin only)
  app.get('/api/users', authenticateToken as any, requireAdmin as any, getUsers as any);
  app.post('/api/users', authenticateToken as any, requireAdmin as any, createUser as any);
  app.put('/api/users/:id', authenticateToken as any, requireAdmin as any, updateUser as any);
  app.delete('/api/users/:id', authenticateToken as any, requireAdmin as any, deleteUser as any);

  // Settings
  app.get('/api/settings', authenticateToken as any, getSettings as any);
  app.put('/api/settings', authenticateToken as any, requireAdmin as any, updateSettings as any);

  // Backup & Restore
  app.get('/api/backup/sqlite', authenticateToken as any, requireAdmin as any, exportSqliteBackup as any);
  app.get('/api/backup/json', authenticateToken as any, requireAdmin as any, exportJsonBackup as any);
  app.post('/api/backup/restore', authenticateToken as any, requireAdmin as any, restoreJsonBackup as any);

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 POS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
});

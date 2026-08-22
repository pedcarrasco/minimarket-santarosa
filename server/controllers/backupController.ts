import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { getDatabase, saveDatabase } from '../db/database.js';

const DB_PATH = path.join(process.cwd(), 'minimarket.db');

export async function exportSqliteBackup(req: Request, res: Response) {
  try {
    const db = await getDatabase();
    saveDatabase();

    if (!fs.existsSync(DB_PATH)) {
      return res.status(404).json({ error: 'Archivo de base de datos no encontrado' });
    }

    const fileData = fs.readFileSync(DB_PATH);
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
    
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', `attachment; filename="minimarket_backup_${dateStr}.sqlite"`);
    return res.send(fileData);
  } catch (error) {
    console.error('Error exporting sqlite backup:', error);
    return res.status(500).json({ error: 'Error al exportar base de datos' });
  }
}

export async function exportJsonBackup(req: Request, res: Response) {
  try {
    const db = await getDatabase();

    const fetchAll = (tableName: string) => {
      const stmt = db.prepare(`SELECT * FROM ${tableName}`);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return rows;
    };

    const backupData = {
      version: '1.0',
      exported_at: new Date().toISOString(),
      users: fetchAll('users'),
      categories: fetchAll('categories'),
      products: fetchAll('products'),
      sales: fetchAll('sales'),
      sale_items: fetchAll('sale_items'),
      settings: fetchAll('settings')
    };

    const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="minimarket_data_${dateStr}.json"`);
    return res.json(backupData);
  } catch (error) {
    console.error('Error exporting json backup:', error);
    return res.status(500).json({ error: 'Error al exportar respaldo en JSON' });
  }
}

export async function restoreJsonBackup(req: Request, res: Response) {
  try {
    const { data } = req.body;
    if (!data || !data.products || !data.categories) {
      return res.status(400).json({ error: 'Formato de respaldo JSON inválido.' });
    }

    const db = await getDatabase();

    db.run('BEGIN TRANSACTION');

    try {
      // Clear existing records safely
      db.run('DELETE FROM sale_items');
      db.run('DELETE FROM sales');
      db.run('DELETE FROM products');
      db.run('DELETE FROM categories');

      // Restore categories
      if (Array.isArray(data.categories)) {
        for (const cat of data.categories) {
          db.run('INSERT INTO categories (id, name, created_at) VALUES (:id, :name, :created_at)', {
            ':id': cat.id,
            ':name': cat.name,
            ':created_at': cat.created_at || new Date().toISOString()
          });
        }
      }

      // Restore products
      if (Array.isArray(data.products)) {
        for (const prod of data.products) {
          db.run(`
            INSERT INTO products (
              id, barcode, name, description, category_id, purchase_price, sale_price, stock, minimum_stock, created_at, updated_at
            ) VALUES (
              :id, :barcode, :name, :description, :category_id, :purchase_price, :sale_price, :stock, :minimum_stock, :created_at, :updated_at
            )
          `, {
            ':id': prod.id,
            ':barcode': prod.barcode,
            ':name': prod.name,
            ':description': prod.description || '',
            ':category_id': prod.category_id,
            ':purchase_price': prod.purchase_price || 0,
            ':sale_price': prod.sale_price || 0,
            ':stock': prod.stock || 0,
            ':minimum_stock': prod.minimum_stock || 5,
            ':created_at': prod.created_at || new Date().toISOString(),
            ':updated_at': prod.updated_at || new Date().toISOString()
          });
        }
      }

      // Restore sales if available
      if (Array.isArray(data.sales)) {
        for (const s of data.sales) {
          db.run(`
            INSERT INTO sales (id, user_id, total, payment_method, cash_received, cash_change, created_at)
            VALUES (:id, :user_id, :total, :payment_method, :cash_received, :cash_change, :created_at)
          `, {
            ':id': s.id,
            ':user_id': s.user_id,
            ':total': s.total,
            ':payment_method': s.payment_method,
            ':cash_received': s.cash_received || 0,
            ':cash_change': s.cash_change || 0,
            ':created_at': s.created_at
          });
        }
      }

      // Restore sale_items
      if (Array.isArray(data.sale_items)) {
        for (const si of data.sale_items) {
          db.run(`
            INSERT INTO sale_items (id, sale_id, product_id, product_name, barcode, quantity, unit_price, subtotal)
            VALUES (:id, :sale_id, :product_id, :product_name, :barcode, :quantity, :unit_price, :subtotal)
          `, {
            ':id': si.id,
            ':sale_id': si.sale_id,
            ':product_id': si.product_id,
            ':product_name': si.product_name,
            ':barcode': si.barcode || '',
            ':quantity': si.quantity,
            ':unit_price': si.unit_price,
            ':subtotal': si.subtotal
          });
        }
      }

      db.run('COMMIT');
      saveDatabase();

      return res.json({ message: 'Respaldo restaurado exitosamente.' });
    } catch (restoreErr) {
      db.run('ROLLBACK');
      throw restoreErr;
    }
  } catch (error: any) {
    console.error('Error restoring backup:', error);
    return res.status(500).json({ error: error.message || 'Error al restaurar respaldo' });
  }
}

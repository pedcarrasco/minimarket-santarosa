import { Response } from 'express';
import { getDatabase, saveDatabase } from '../db/database.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

interface CartItemInput {
  product_id: number;
  quantity: number;
  unit_price: number;
}

export async function createSale(req: AuthenticatedRequest, res: Response) {
  try {
    const { items, payment_method, cash_received } = req.body;
    const userId = req.user?.id || 1;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'El carrito de compras está vacío.' });
    }

    if (!['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'].includes(payment_method)) {
      return res.status(400).json({ error: 'Método de pago no válido.' });
    }

    const db = await getDatabase();

    // Verify stock and compute total
    let calculatedTotal = 0;
    const validatedItems: Array<{
      product_id: number;
      product_name: string;
      barcode: string;
      quantity: number;
      unit_price: number;
      subtotal: number;
    }> = [];

    for (const item of items as CartItemInput[]) {
      const stmt = db.prepare('SELECT id, name, barcode, sale_price, stock FROM products WHERE id = :id');
      stmt.bind({ ':id': item.product_id });

      if (!stmt.step()) {
        stmt.free();
        return res.status(400).json({ error: `El producto ID ${item.product_id} no existe.` });
      }

      const prod = stmt.getAsObject() as {
        id: number;
        name: string;
        barcode: string;
        sale_price: number;
        stock: number;
      };
      stmt.free();

      if (prod.stock < item.quantity) {
        return res.status(400).json({
          error: `Stock insuficiente para "${prod.name}". Stock disponible: ${prod.stock}, solicitado: ${item.quantity}.`
        });
      }

      const unitPrice = item.unit_price !== undefined ? Number(item.unit_price) : prod.sale_price;
      const subtotal = unitPrice * item.quantity;
      calculatedTotal += subtotal;

      validatedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        barcode: prod.barcode,
        quantity: item.quantity,
        unit_price: unitPrice,
        subtotal
      });
    }

    const cashReceivedNum = Number(cash_received) || calculatedTotal;
    const cashChangeNum = payment_method === 'EFECTIVO' ? Math.max(0, cashReceivedNum - calculatedTotal) : 0;

    // Begin transaction
    db.run('BEGIN TRANSACTION');

    try {
      // 1. Insert into sales
      db.run(`
        INSERT INTO sales (user_id, total, payment_method, cash_received, cash_change)
        VALUES (:user_id, :total, :payment_method, :cash_received, :cash_change)
      `, {
        ':user_id': userId,
        ':total': calculatedTotal,
        ':payment_method': payment_method,
        ':cash_received': cashReceivedNum,
        ':cash_change': cashChangeNum
      });

      // Get last inserted sale ID
      const lastIdStmt = db.prepare('SELECT last_insert_rowid() as id');
      lastIdStmt.step();
      const saleId = Number(lastIdStmt.getAsObject().id);
      lastIdStmt.free();

      // 2. Insert items and deduct stock
      for (const item of validatedItems) {
        db.run(`
          INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, subtotal)
          VALUES (:sale_id, :product_id, :product_name, :barcode, :quantity, :unit_price, :subtotal)
        `, {
          ':sale_id': saleId,
          ':product_id': item.product_id,
          ':product_name': item.product_name,
          ':barcode': item.barcode,
          ':quantity': item.quantity,
          ':unit_price': item.unit_price,
          ':subtotal': item.subtotal
        });

        db.run(`
          UPDATE products 
          SET stock = MAX(0, stock - :quantity), updated_at = CURRENT_TIMESTAMP
          WHERE id = :product_id
        `, {
          ':quantity': item.quantity,
          ':product_id': item.product_id
        });
      }

      db.run('COMMIT');
      saveDatabase();

      return res.status(201).json({
        message: 'Venta registrada correctamente.',
        sale: {
          id: saleId,
          total: calculatedTotal,
          payment_method,
          cash_received: cashReceivedNum,
          cash_change: cashChangeNum,
          items_count: validatedItems.length,
          created_at: new Date().toISOString()
        }
      });
    } catch (txError) {
      db.run('ROLLBACK');
      throw txError;
    }
  } catch (error: any) {
    console.error('Error creating sale:', error);
    return res.status(500).json({ error: error.message || 'Error al procesar la venta.' });
  }
}

export async function getSales(req: AuthenticatedRequest, res: Response) {
  try {
    const { filter, start_date, end_date, payment_method } = req.query;
    const db = await getDatabase();

    let sql = `
      SELECT 
        s.id,
        s.total,
        s.payment_method,
        s.cash_received,
        s.cash_change,
        s.created_at,
        u.name as user_name,
        u.username,
        COUNT(si.id) as items_count,
        SUM(si.quantity) as total_units
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN sale_items si ON s.id = si.sale_id
      WHERE 1=1
    `;
    const params: Record<string, any> = {};

    if (payment_method) {
      sql += ` AND s.payment_method = :payment_method`;
      params[':payment_method'] = payment_method;
    }

    if (filter === 'today') {
      sql += ` AND date(s.created_at) = date('now', 'localtime')`;
    } else if (filter === 'yesterday') {
      sql += ` AND date(s.created_at) = date('now', '-1 day', 'localtime')`;
    } else if (filter === 'last_7_days') {
      sql += ` AND date(s.created_at) >= date('now', '-7 days', 'localtime')`;
    } else if (filter === 'this_month') {
      sql += ` AND strftime('%Y-%m', s.created_at) = strftime('%Y-%m', 'now', 'localtime')`;
    } else if (start_date && end_date) {
      sql += ` AND date(s.created_at) BETWEEN date(:start_date) AND date(:end_date)`;
      params[':start_date'] = start_date;
      params[':end_date'] = end_date;
    }

    sql += ` GROUP BY s.id ORDER BY s.created_at DESC`;

    const stmt = db.prepare(sql);
    stmt.bind(params);

    const sales = [];
    while (stmt.step()) {
      sales.push(stmt.getAsObject());
    }
    stmt.free();

    return res.json(sales);
  } catch (error) {
    console.error('Error fetching sales:', error);
    return res.status(500).json({ error: 'Error al obtener historial de ventas' });
  }
}

export async function getSaleById(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    const saleStmt = db.prepare(`
      SELECT 
        s.*,
        u.name as cashier_name,
        u.username as cashier_username
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.id = :id
    `);
    saleStmt.bind({ ':id': Number(id) });

    if (!saleStmt.step()) {
      saleStmt.free();
      return res.status(404).json({ error: 'Venta no encontrada.' });
    }

    const sale = saleStmt.getAsObject();
    saleStmt.free();

    // Get line items
    const itemsStmt = db.prepare(`
      SELECT 
        si.*,
        p.category_id,
        c.name as category_name
      FROM sale_items si
      LEFT JOIN products p ON si.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE si.sale_id = :sale_id
    `);
    itemsStmt.bind({ ':sale_id': Number(id) });

    const items = [];
    while (itemsStmt.step()) {
      items.push(itemsStmt.getAsObject());
    }
    itemsStmt.free();

    return res.json({
      ...sale,
      items
    });
  } catch (error) {
    console.error('Error fetching sale details:', error);
    return res.status(500).json({ error: 'Error al cargar detalles de la venta' });
  }
}

import { Request, Response } from 'express';
import { getDatabase } from '../db/database.js';

export async function getDashboardStats(req: Request, res: Response) {
  try {
    const db = await getDatabase();

    // 1. Sales today
    const salesTodayStmt = db.prepare(`
      SELECT 
        COALESCE(SUM(total), 0) as total_sales_today,
        COUNT(id) as count_sales_today
      FROM sales 
      WHERE date(created_at) = date('now', 'localtime')
    `);
    salesTodayStmt.step();
    const todayStats = salesTodayStmt.getAsObject();
    salesTodayStmt.free();

    // 2. Sales this month
    const salesMonthStmt = db.prepare(`
      SELECT 
        COALESCE(SUM(total), 0) as total_sales_month,
        COUNT(id) as count_sales_month
      FROM sales 
      WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', 'localtime')
    `);
    salesMonthStmt.step();
    const monthStats = salesMonthStmt.getAsObject();
    salesMonthStmt.free();

    // 3. Products summary
    const prodStatsStmt = db.prepare(`
      SELECT 
        COUNT(id) as total_products,
        COALESCE(SUM(stock), 0) as total_stock_units,
        SUM(CASE WHEN stock <= 0 THEN 1 ELSE 0 END) as out_of_stock_count,
        SUM(CASE WHEN stock > 0 AND stock <= minimum_stock THEN 1 ELSE 0 END) as low_stock_count,
        COALESCE(SUM(stock * purchase_price), 0) as total_inventory_cost,
        COALESCE(SUM(stock * sale_price), 0) as total_inventory_value
      FROM products
    `);
    prodStatsStmt.step();
    const prodStats = prodStatsStmt.getAsObject();
    prodStatsStmt.free();

    // 4. Low stock products list
    const lowStockStmt = db.prepare(`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.stock <= p.minimum_stock
      ORDER BY p.stock ASC, p.name ASC
      LIMIT 10
    `);
    const lowStockProducts = [];
    while (lowStockStmt.step()) {
      lowStockProducts.push(lowStockStmt.getAsObject());
    }
    lowStockStmt.free();

    // 5. Sales last 7 days chart data
    const last7DaysStmt = db.prepare(`
      WITH RECURSIVE dates(date_val) AS (
        SELECT date('now', '-6 days', 'localtime')
        UNION ALL
        SELECT date(date_val, '+1 day')
        FROM dates
        WHERE date_val < date('now', 'localtime')
      )
      SELECT 
        d.date_val as date,
        COALESCE(SUM(s.total), 0) as total,
        COUNT(s.id) as count
      FROM dates d
      LEFT JOIN sales s ON date(s.created_at) = d.date_val
      GROUP BY d.date_val
      ORDER BY d.date_val ASC
    `);
    const last7Days = [];
    while (last7DaysStmt.step()) {
      last7Days.push(last7DaysStmt.getAsObject());
    }
    last7DaysStmt.free();

    // 6. Top selling products
    const topProductsStmt = db.prepare(`
      SELECT 
        si.product_id,
        si.product_name,
        p.barcode,
        SUM(si.quantity) as total_quantity,
        SUM(si.subtotal) as total_revenue
      FROM sale_items si
      LEFT JOIN products p ON si.product_id = p.id
      GROUP BY si.product_id
      ORDER BY total_quantity DESC
      LIMIT 5
    `);
    const topProducts = [];
    while (topProductsStmt.step()) {
      topProducts.push(topProductsStmt.getAsObject());
    }
    topProductsStmt.free();

    return res.json({
      today: {
        total: Number(todayStats.total_sales_today),
        count: Number(todayStats.count_sales_today)
      },
      month: {
        total: Number(monthStats.total_sales_month),
        count: Number(monthStats.count_sales_month)
      },
      products: {
        total: Number(prodStats.total_products),
        total_units: Number(prodStats.total_stock_units),
        out_of_stock: Number(prodStats.out_of_stock_count),
        low_stock: Number(prodStats.low_stock_count),
        inventory_cost: Number(prodStats.total_inventory_cost),
        inventory_value: Number(prodStats.total_inventory_value)
      },
      lowStockProducts,
      last7Days,
      topProducts
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return res.status(500).json({ error: 'Error al generar estadísticas del dashboard' });
  }
}

export async function getDetailedReports(req: Request, res: Response) {
  try {
    const { period, start_date, end_date } = req.query;
    const db = await getDatabase();

    let dateFilter = `date(s.created_at) >= date('now', '-30 days', 'localtime')`;
    if (period === 'today') {
      dateFilter = `date(s.created_at) = date('now', 'localtime')`;
    } else if (period === 'week') {
      dateFilter = `date(s.created_at) >= date('now', '-7 days', 'localtime')`;
    } else if (period === 'month') {
      dateFilter = `strftime('%Y-%m', s.created_at) = strftime('%Y-%m', 'now', 'localtime')`;
    } else if (start_date && end_date) {
      dateFilter = `date(s.created_at) BETWEEN date('${start_date}') AND date('${end_date}')`;
    }

    // Payment methods breakdown
    const paymentStmt = db.prepare(`
      SELECT 
        s.payment_method,
        COUNT(s.id) as count,
        COALESCE(SUM(s.total), 0) as total
      FROM sales s
      WHERE ${dateFilter}
      GROUP BY s.payment_method
    `);
    const paymentMethods = [];
    while (paymentStmt.step()) {
      paymentMethods.push(paymentStmt.getAsObject());
    }
    paymentStmt.free();

    // Top 10 products sold in period
    const topProdStmt = db.prepare(`
      SELECT 
        si.product_name,
        si.barcode,
        SUM(si.quantity) as quantity_sold,
        SUM(si.subtotal) as total_sales,
        SUM(si.quantity * p.purchase_price) as estimated_cost,
        (SUM(si.subtotal) - SUM(si.quantity * p.purchase_price)) as estimated_profit
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      LEFT JOIN products p ON si.product_id = p.id
      WHERE ${dateFilter}
      GROUP BY si.product_id
      ORDER BY quantity_sold DESC
      LIMIT 10
    `);
    const topProducts = [];
    while (topProdStmt.step()) {
      topProducts.push(topProdStmt.getAsObject());
    }
    topProdStmt.free();

    // Summary aggregates
    const summaryStmt = db.prepare(`
      SELECT 
        COUNT(s.id) as total_orders,
        COALESCE(SUM(s.total), 0) as gross_sales,
        COALESCE(AVG(s.total), 0) as avg_ticket
      FROM sales s
      WHERE ${dateFilter}
    `);
    summaryStmt.step();
    const summary = summaryStmt.getAsObject();
    summaryStmt.free();

    return res.json({
      summary: {
        total_orders: Number(summary.total_orders),
        gross_sales: Number(summary.gross_sales),
        avg_ticket: Number(summary.avg_ticket)
      },
      paymentMethods,
      topProducts
    });
  } catch (error) {
    console.error('Error generating detailed reports:', error);
    return res.status(500).json({ error: 'Error al generar el reporte' });
  }
}

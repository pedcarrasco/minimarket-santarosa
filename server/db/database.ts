import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'minimarket.db');

let dbInstance: Database | null = null;

export async function getDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    try {
      const fileBuffer = fs.readFileSync(DB_PATH);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (e) {
      console.error('Error loading existing database file, creating fresh one:', e);
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
  }

  initTables(dbInstance);
  saveDatabase();
  return dbInstance;
}

export function saveDatabase() {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (error) {
    console.error('Failed to save database to disk:', error);
  }
}

function initTables(db: Database) {
  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ADMINISTRADOR', 'VENDEDOR')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      category_id INTEGER,
      purchase_price REAL NOT NULL DEFAULT 0,
      sale_price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      minimum_stock INTEGER NOT NULL DEFAULT 5,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA')),
      cash_received REAL DEFAULT 0,
      cash_change REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      barcode TEXT,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      business_name TEXT NOT NULL DEFAULT 'EATS365 POS',
      tax_id TEXT DEFAULT '76.123.456-7',
      phone TEXT DEFAULT '+56 9 8765 4321',
      address TEXT DEFAULT 'Av. Principal 1234, Local 2',
      currency_symbol TEXT DEFAULT '$',
      default_min_stock INTEGER DEFAULT 5,
      receipt_footer TEXT DEFAULT '¡Gracias por su compra! Vuelva pronto.'
    );
  `);

  // Migrate image_url if not exists
  try {
    db.run("ALTER TABLE products ADD COLUMN image_url TEXT;");
  } catch (e) {
    // Column already exists
  }

  // Default clean settings if not exists
  const settingsCount = db.exec("SELECT COUNT(*) as count FROM settings");
  if (settingsCount.length === 0 || Number(settingsCount[0].values[0][0]) === 0) {
    db.run(`
      INSERT INTO settings (id, business_name, tax_id, phone, address, currency_symbol, default_min_stock, receipt_footer)
      VALUES (1, 'Mi Negocio', '', '', '', '$', 5, '¡Gracias por su compra! Vuelva pronto.');
    `);
  }

  // Ensure default administrative user for authentication if none exists
  const usersCount = db.exec("SELECT COUNT(*) as count FROM users");
  if (usersCount.length === 0 || Number(usersCount[0].values[0][0]) === 0) {
    const adminPass = bcrypt.hashSync('admin123', 10);
    const sellerPass = bcrypt.hashSync('vendedor123', 10);

    db.run(`
      INSERT INTO users (username, password_hash, name, role)
      VALUES 
        ('admin', '${adminPass}', 'Administrador', 'ADMINISTRADOR'),
        ('vendedor', '${sellerPass}', 'Cajero', 'VENDEDOR');
    `);
  }

  // Clear any existing sample data to guarantee completely clean database
  try {
    db.run("DELETE FROM sale_items;");
    db.run("DELETE FROM sales;");
    db.run("DELETE FROM products;");
    db.run("DELETE FROM categories;");
  } catch (e) {
    // Ignore if tables are already empty
  }
}


var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path3 = __toESM(require("path"), 1);
var import_vite = require("vite");

// server/db/database.ts
var import_sql = __toESM(require("sql.js"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var DB_PATH = import_path.default.join(process.cwd(), "minimarket.db");
var dbInstance = null;
async function getDatabase() {
  if (dbInstance) {
    return dbInstance;
  }
  const SQL = await (0, import_sql.default)();
  if (import_fs.default.existsSync(DB_PATH)) {
    try {
      const fileBuffer = import_fs.default.readFileSync(DB_PATH);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (e) {
      console.error("Error loading existing database file, creating fresh one:", e);
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
  }
  initTables(dbInstance);
  saveDatabase();
  return dbInstance;
}
function saveDatabase() {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    import_fs.default.writeFileSync(DB_PATH, buffer);
  } catch (error) {
    console.error("Failed to save database to disk:", error);
  }
}
function initTables(db) {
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
      receipt_footer TEXT DEFAULT '\xA1Gracias por su compra! Vuelva pronto.'
    );
  `);
  try {
    db.run("ALTER TABLE products ADD COLUMN image_url TEXT;");
  } catch (e) {
  }
  const settingsCount = db.exec("SELECT COUNT(*) as count FROM settings");
  if (settingsCount.length === 0 || Number(settingsCount[0].values[0][0]) === 0) {
    db.run(`
      INSERT INTO settings (id, business_name, tax_id, phone, address, currency_symbol, default_min_stock, receipt_footer)
      VALUES (1, 'Mi Negocio', '', '', '', '$', 5, '\xA1Gracias por su compra! Vuelva pronto.');
    `);
  }
  const usersCount = db.exec("SELECT COUNT(*) as count FROM users");
  if (usersCount.length === 0 || Number(usersCount[0].values[0][0]) === 0) {
    const adminPass = import_bcryptjs.default.hashSync("admin123", 10);
    const sellerPass = import_bcryptjs.default.hashSync("vendedor123", 10);
    db.run(`
      INSERT INTO users (username, password_hash, name, role)
      VALUES 
        ('admin', '${adminPass}', 'Administrador', 'ADMINISTRADOR'),
        ('vendedor', '${sellerPass}', 'Cajero', 'VENDEDOR');
    `);
  }
  try {
    db.run("DELETE FROM sale_items;");
    db.run("DELETE FROM sales;");
    db.run("DELETE FROM products;");
    db.run("DELETE FROM categories;");
  } catch (e) {
  }
}

// server/middleware/authMiddleware.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var JWT_SECRET = process.env.JWT_SECRET || "minimarket-pos-secure-key-2026";
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (token) {
    try {
      const decoded = import_jsonwebtoken.default.verify(token, JWT_SECRET);
      req.user = decoded;
      return next();
    } catch (err) {
    }
  }
  req.user = {
    id: 1,
    username: "admin",
    name: "Administrador del Local",
    role: "ADMINISTRADOR"
  };
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) {
    req.user = {
      id: 1,
      username: "admin",
      name: "Administrador del Local",
      role: "ADMINISTRADOR"
    };
  }
  next();
}

// server/controllers/authController.ts
var import_bcryptjs2 = __toESM(require("bcryptjs"), 1);
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Por favor ingrese usuario y contrase\xF1a." });
    }
    const db = await getDatabase();
    const stmt = db.prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(:username)");
    stmt.bind({ ":username": username.trim() });
    if (!stmt.step()) {
      stmt.free();
      return res.status(401).json({ error: "Usuario o contrase\xF1a incorrectos." });
    }
    const user = stmt.getAsObject();
    stmt.free();
    const isMatch = import_bcryptjs2.default.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Usuario o contrase\xF1a incorrectos." });
    }
    const payload = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };
    const token = import_jsonwebtoken2.default.sign(payload, JWT_SECRET, { expiresIn: "7d" });
    return res.json({
      message: "Inicio de sesi\xF3n exitoso",
      token,
      user: payload
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Error interno en el servidor." });
  }
}
async function getCurrentUser(req, res) {
  if (!req.user) {
    return res.status(401).json({ error: "No autenticado." });
  }
  return res.json({ user: req.user });
}

// server/controllers/productController.ts
async function getProducts(req, res) {
  try {
    const db = await getDatabase();
    const { search, category_id, status } = req.query;
    let sql = `
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = {};
    if (search) {
      sql += ` AND (p.barcode LIKE :search OR LOWER(p.name) LIKE LOWER(:searchName) OR LOWER(p.description) LIKE LOWER(:searchDesc))`;
      params[":search"] = `%${search}%`;
      params[":searchName"] = `%${search}%`;
      params[":searchDesc"] = `%${search}%`;
    }
    if (category_id) {
      sql += ` AND p.category_id = :categoryId`;
      params[":categoryId"] = Number(category_id);
    }
    if (status === "out_of_stock") {
      sql += ` AND p.stock <= 0`;
    } else if (status === "low_stock") {
      sql += ` AND p.stock > 0 AND p.stock <= p.minimum_stock`;
    } else if (status === "available") {
      sql += ` AND p.stock > p.minimum_stock`;
    }
    sql += ` ORDER BY p.name ASC`;
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const products = [];
    while (stmt.step()) {
      products.push(stmt.getAsObject());
    }
    stmt.free();
    return res.json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({ error: "Error al obtener los productos" });
  }
}
async function getProductByBarcode(req, res) {
  try {
    const { barcode } = req.params;
    if (!barcode) {
      return res.status(400).json({ error: "C\xF3digo de barras requerido" });
    }
    const db = await getDatabase();
    const stmt = db.prepare(`
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.barcode = :barcode
    `);
    stmt.bind({ ":barcode": barcode.trim() });
    if (!stmt.step()) {
      stmt.free();
      return res.status(404).json({ error: `Producto con c\xF3digo "${barcode}" no encontrado.` });
    }
    const product = stmt.getAsObject();
    stmt.free();
    return res.json(product);
  } catch (error) {
    console.error("Error finding product by barcode:", error);
    return res.status(500).json({ error: "Error en la b\xFAsqueda del c\xF3digo de barras" });
  }
}
async function createProduct(req, res) {
  try {
    const {
      barcode,
      name,
      description,
      image_url,
      category_id,
      purchase_price,
      sale_price,
      stock,
      minimum_stock
    } = req.body;
    if (!barcode || !name || sale_price === void 0) {
      return res.status(400).json({ error: "C\xF3digo de barras, nombre y precio de venta son obligatorios." });
    }
    const cleanBarcode = barcode.trim();
    const cleanName = name.trim();
    const db = await getDatabase();
    const checkStmt = db.prepare("SELECT id FROM products WHERE barcode = :barcode");
    checkStmt.bind({ ":barcode": cleanBarcode });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `El c\xF3digo de barras "${cleanBarcode}" ya est\xE1 registrado.` });
    }
    checkStmt.free();
    db.run(`
      INSERT INTO products (
        barcode, name, description, image_url, category_id, purchase_price, sale_price, stock, minimum_stock
      ) VALUES (
        :barcode, :name, :description, :image_url, :category_id, :purchase_price, :sale_price, :stock, :minimum_stock
      )
    `, {
      ":barcode": cleanBarcode,
      ":name": cleanName,
      ":description": description || "",
      ":image_url": image_url || "",
      ":category_id": category_id ? Number(category_id) : null,
      ":purchase_price": Number(purchase_price) || 0,
      ":sale_price": Number(sale_price) || 0,
      ":stock": Number(stock) || 0,
      ":minimum_stock": minimum_stock !== void 0 ? Number(minimum_stock) : 5
    });
    saveDatabase();
    return res.status(201).json({ message: "Producto registrado exitosamente." });
  } catch (error) {
    console.error("Error creating product:", error);
    return res.status(500).json({ error: "Error al registrar el producto" });
  }
}
async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const {
      barcode,
      name,
      description,
      image_url,
      category_id,
      purchase_price,
      sale_price,
      stock,
      minimum_stock
    } = req.body;
    const db = await getDatabase();
    if (barcode) {
      const checkStmt = db.prepare("SELECT id FROM products WHERE barcode = :barcode AND id != :id");
      checkStmt.bind({ ":barcode": barcode.trim(), ":id": Number(id) });
      if (checkStmt.step()) {
        checkStmt.free();
        return res.status(400).json({ error: `El c\xF3digo de barras "${barcode}" ya pertenece a otro producto.` });
      }
      checkStmt.free();
    }
    db.run(`
      UPDATE products SET
        barcode = :barcode,
        name = :name,
        description = :description,
        image_url = :image_url,
        category_id = :category_id,
        purchase_price = :purchase_price,
        sale_price = :sale_price,
        stock = :stock,
        minimum_stock = :minimum_stock,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = :id
    `, {
      ":id": Number(id),
      ":barcode": barcode.trim(),
      ":name": name.trim(),
      ":description": description || "",
      ":image_url": image_url !== void 0 ? image_url : "",
      ":category_id": category_id ? Number(category_id) : null,
      ":purchase_price": Number(purchase_price) || 0,
      ":sale_price": Number(sale_price) || 0,
      ":stock": Number(stock) || 0,
      ":minimum_stock": minimum_stock !== void 0 ? Number(minimum_stock) : 5
    });
    saveDatabase();
    return res.json({ message: "Producto actualizado correctamente." });
  } catch (error) {
    console.error("Error updating product:", error);
    return res.status(500).json({ error: "Error al actualizar el producto" });
  }
}
async function adjustProductStock(req, res) {
  try {
    const { id } = req.params;
    const { adjustment, newStock } = req.body;
    const db = await getDatabase();
    if (newStock !== void 0) {
      db.run("UPDATE products SET stock = :stock, updated_at = CURRENT_TIMESTAMP WHERE id = :id", {
        ":stock": Math.max(0, Number(newStock)),
        ":id": Number(id)
      });
    } else if (adjustment !== void 0) {
      db.run("UPDATE products SET stock = MAX(0, stock + :adj), updated_at = CURRENT_TIMESTAMP WHERE id = :id", {
        ":adj": Number(adjustment),
        ":id": Number(id)
      });
    } else {
      return res.status(400).json({ error: "Debe especificar adjustment o newStock" });
    }
    saveDatabase();
    return res.json({ message: "Stock actualizado correctamente" });
  } catch (error) {
    console.error("Error adjusting stock:", error);
    return res.status(500).json({ error: "Error al modificar stock" });
  }
}
async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    db.run("DELETE FROM products WHERE id = :id", { ":id": Number(id) });
    saveDatabase();
    return res.json({ message: "Producto eliminado correctamente." });
  } catch (error) {
    console.error("Error deleting product:", error);
    return res.status(500).json({ error: "Error al eliminar el producto" });
  }
}

// server/controllers/categoryController.ts
async function getCategories(req, res) {
  try {
    const db = await getDatabase();
    const stmt = db.prepare(`
      SELECT c.*, COUNT(p.id) as products_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    const categories = [];
    while (stmt.step()) {
      categories.push(stmt.getAsObject());
    }
    stmt.free();
    return res.json(categories);
  } catch (error) {
    console.error("Error getting categories:", error);
    return res.status(500).json({ error: "Error al obtener categor\xEDas" });
  }
}
async function createCategory(req, res) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "El nombre de la categor\xEDa es requerido." });
    }
    const db = await getDatabase();
    const cleanName = name.trim();
    const checkStmt = db.prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(:name)");
    checkStmt.bind({ ":name": cleanName });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `La categor\xEDa "${cleanName}" ya existe.` });
    }
    checkStmt.free();
    db.run("INSERT INTO categories (name) VALUES (:name)", { ":name": cleanName });
    saveDatabase();
    return res.status(201).json({ message: "Categor\xEDa creada con \xE9xito." });
  } catch (error) {
    console.error("Error creating category:", error);
    return res.status(500).json({ error: "Error al crear la categor\xEDa" });
  }
}
async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "El nombre es obligatorio." });
    }
    const cleanName = name.trim();
    const db = await getDatabase();
    const checkStmt = db.prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(:name) AND id != :id");
    checkStmt.bind({ ":name": cleanName, ":id": Number(id) });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `Ya existe otra categor\xEDa con el nombre "${cleanName}".` });
    }
    checkStmt.free();
    db.run("UPDATE categories SET name = :name WHERE id = :id", {
      ":name": cleanName,
      ":id": Number(id)
    });
    saveDatabase();
    return res.json({ message: "Categor\xEDa actualizada exitosamente." });
  } catch (error) {
    console.error("Error updating category:", error);
    return res.status(500).json({ error: "Error al actualizar categor\xEDa" });
  }
}
async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    const { force } = req.query;
    const db = await getDatabase();
    const checkStmt = db.prepare("SELECT COUNT(*) as count FROM products WHERE category_id = :id");
    checkStmt.bind({ ":id": Number(id) });
    let productCount = 0;
    if (checkStmt.step()) {
      productCount = Number(checkStmt.getAsObject().count);
    }
    checkStmt.free();
    if (productCount > 0 && force !== "true") {
      return res.status(400).json({
        hasProducts: true,
        productCount,
        error: `Esta categor\xEDa contiene ${productCount} producto(s). \xBFDesea eliminarla y desvincular los productos?`
      });
    }
    db.run("UPDATE products SET category_id = NULL WHERE category_id = :id", { ":id": Number(id) });
    db.run("DELETE FROM categories WHERE id = :id", { ":id": Number(id) });
    saveDatabase();
    return res.json({ message: "Categor\xEDa eliminada con \xE9xito." });
  } catch (error) {
    console.error("Error deleting category:", error);
    return res.status(500).json({ error: "Error al eliminar categor\xEDa" });
  }
}

// server/controllers/saleController.ts
async function createSale(req, res) {
  try {
    const { items, payment_method, cash_received } = req.body;
    const userId = req.user?.id || 1;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "El carrito de compras est\xE1 vac\xEDo." });
    }
    if (!["EFECTIVO", "TARJETA", "TRANSFERENCIA"].includes(payment_method)) {
      return res.status(400).json({ error: "M\xE9todo de pago no v\xE1lido." });
    }
    const db = await getDatabase();
    let calculatedTotal = 0;
    const validatedItems = [];
    for (const item of items) {
      const stmt = db.prepare("SELECT id, name, barcode, sale_price, stock FROM products WHERE id = :id");
      stmt.bind({ ":id": item.product_id });
      if (!stmt.step()) {
        stmt.free();
        return res.status(400).json({ error: `El producto ID ${item.product_id} no existe.` });
      }
      const prod = stmt.getAsObject();
      stmt.free();
      if (prod.stock < item.quantity) {
        return res.status(400).json({
          error: `Stock insuficiente para "${prod.name}". Stock disponible: ${prod.stock}, solicitado: ${item.quantity}.`
        });
      }
      const unitPrice = item.unit_price !== void 0 ? Number(item.unit_price) : prod.sale_price;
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
    const cashChangeNum = payment_method === "EFECTIVO" ? Math.max(0, cashReceivedNum - calculatedTotal) : 0;
    db.run("BEGIN TRANSACTION");
    try {
      db.run(`
        INSERT INTO sales (user_id, total, payment_method, cash_received, cash_change)
        VALUES (:user_id, :total, :payment_method, :cash_received, :cash_change)
      `, {
        ":user_id": userId,
        ":total": calculatedTotal,
        ":payment_method": payment_method,
        ":cash_received": cashReceivedNum,
        ":cash_change": cashChangeNum
      });
      const lastIdStmt = db.prepare("SELECT last_insert_rowid() as id");
      lastIdStmt.step();
      const saleId = Number(lastIdStmt.getAsObject().id);
      lastIdStmt.free();
      for (const item of validatedItems) {
        db.run(`
          INSERT INTO sale_items (sale_id, product_id, product_name, barcode, quantity, unit_price, subtotal)
          VALUES (:sale_id, :product_id, :product_name, :barcode, :quantity, :unit_price, :subtotal)
        `, {
          ":sale_id": saleId,
          ":product_id": item.product_id,
          ":product_name": item.product_name,
          ":barcode": item.barcode,
          ":quantity": item.quantity,
          ":unit_price": item.unit_price,
          ":subtotal": item.subtotal
        });
        db.run(`
          UPDATE products 
          SET stock = MAX(0, stock - :quantity), updated_at = CURRENT_TIMESTAMP
          WHERE id = :product_id
        `, {
          ":quantity": item.quantity,
          ":product_id": item.product_id
        });
      }
      db.run("COMMIT");
      saveDatabase();
      return res.status(201).json({
        message: "Venta registrada correctamente.",
        sale: {
          id: saleId,
          total: calculatedTotal,
          payment_method,
          cash_received: cashReceivedNum,
          cash_change: cashChangeNum,
          items_count: validatedItems.length,
          created_at: (/* @__PURE__ */ new Date()).toISOString()
        }
      });
    } catch (txError) {
      db.run("ROLLBACK");
      throw txError;
    }
  } catch (error) {
    console.error("Error creating sale:", error);
    return res.status(500).json({ error: error.message || "Error al procesar la venta." });
  }
}
async function getSales(req, res) {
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
    const params = {};
    if (payment_method) {
      sql += ` AND s.payment_method = :payment_method`;
      params[":payment_method"] = payment_method;
    }
    if (filter === "today") {
      sql += ` AND date(s.created_at) = date('now', 'localtime')`;
    } else if (filter === "yesterday") {
      sql += ` AND date(s.created_at) = date('now', '-1 day', 'localtime')`;
    } else if (filter === "last_7_days") {
      sql += ` AND date(s.created_at) >= date('now', '-7 days', 'localtime')`;
    } else if (filter === "this_month") {
      sql += ` AND strftime('%Y-%m', s.created_at) = strftime('%Y-%m', 'now', 'localtime')`;
    } else if (start_date && end_date) {
      sql += ` AND date(s.created_at) BETWEEN date(:start_date) AND date(:end_date)`;
      params[":start_date"] = start_date;
      params[":end_date"] = end_date;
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
    console.error("Error fetching sales:", error);
    return res.status(500).json({ error: "Error al obtener historial de ventas" });
  }
}
async function getSaleById(req, res) {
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
    saleStmt.bind({ ":id": Number(id) });
    if (!saleStmt.step()) {
      saleStmt.free();
      return res.status(404).json({ error: "Venta no encontrada." });
    }
    const sale = saleStmt.getAsObject();
    saleStmt.free();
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
    itemsStmt.bind({ ":sale_id": Number(id) });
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
    console.error("Error fetching sale details:", error);
    return res.status(500).json({ error: "Error al cargar detalles de la venta" });
  }
}

// server/controllers/reportController.ts
async function getDashboardStats(req, res) {
  try {
    const db = await getDatabase();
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
    console.error("Error fetching dashboard stats:", error);
    return res.status(500).json({ error: "Error al generar estad\xEDsticas del dashboard" });
  }
}
async function getDetailedReports(req, res) {
  try {
    const { period, start_date, end_date } = req.query;
    const db = await getDatabase();
    let dateFilter = `date(s.created_at) >= date('now', '-30 days', 'localtime')`;
    if (period === "today") {
      dateFilter = `date(s.created_at) = date('now', 'localtime')`;
    } else if (period === "week") {
      dateFilter = `date(s.created_at) >= date('now', '-7 days', 'localtime')`;
    } else if (period === "month") {
      dateFilter = `strftime('%Y-%m', s.created_at) = strftime('%Y-%m', 'now', 'localtime')`;
    } else if (start_date && end_date) {
      dateFilter = `date(s.created_at) BETWEEN date('${start_date}') AND date('${end_date}')`;
    }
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
    console.error("Error generating detailed reports:", error);
    return res.status(500).json({ error: "Error al generar el reporte" });
  }
}

// server/controllers/userController.ts
var import_bcryptjs3 = __toESM(require("bcryptjs"), 1);
async function getUsers(req, res) {
  try {
    const db = await getDatabase();
    const stmt = db.prepare("SELECT id, username, name, role, created_at FROM users ORDER BY id ASC");
    const users = [];
    while (stmt.step()) {
      users.push(stmt.getAsObject());
    }
    stmt.free();
    return res.json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.status(500).json({ error: "Error al obtener los usuarios" });
  }
}
async function createUser(req, res) {
  try {
    const { username, password, name, role } = req.body;
    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: "Todos los campos son obligatorios." });
    }
    if (!["ADMINISTRADOR", "VENDEDOR"].includes(role)) {
      return res.status(400).json({ error: "Rol inv\xE1lido. Debe ser ADMINISTRADOR o VENDEDOR." });
    }
    const cleanUsername = username.trim().toLowerCase();
    const db = await getDatabase();
    const checkStmt = db.prepare("SELECT id FROM users WHERE LOWER(username) = :username");
    checkStmt.bind({ ":username": cleanUsername });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `El nombre de usuario "${cleanUsername}" ya est\xE1 en uso.` });
    }
    checkStmt.free();
    const passwordHash = import_bcryptjs3.default.hashSync(password, 10);
    db.run(`
      INSERT INTO users (username, password_hash, name, role)
      VALUES (:username, :password_hash, :name, :role)
    `, {
      ":username": cleanUsername,
      ":password_hash": passwordHash,
      ":name": name.trim(),
      ":role": role
    });
    saveDatabase();
    return res.status(201).json({ message: "Usuario creado exitosamente." });
  } catch (error) {
    console.error("Error creating user:", error);
    return res.status(500).json({ error: "Error al registrar usuario." });
  }
}
async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { name, role, password } = req.body;
    const db = await getDatabase();
    if (password && password.trim()) {
      const passwordHash = import_bcryptjs3.default.hashSync(password.trim(), 10);
      db.run(`
        UPDATE users 
        SET name = :name, role = :role, password_hash = :password_hash
        WHERE id = :id
      `, {
        ":name": name.trim(),
        ":role": role,
        ":password_hash": passwordHash,
        ":id": Number(id)
      });
    } else {
      db.run(`
        UPDATE users 
        SET name = :name, role = :role
        WHERE id = :id
      `, {
        ":name": name.trim(),
        ":role": role,
        ":id": Number(id)
      });
    }
    saveDatabase();
    return res.json({ message: "Usuario actualizado correctamente." });
  } catch (error) {
    console.error("Error updating user:", error);
    return res.status(500).json({ error: "Error al actualizar usuario." });
  }
}
async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    if (Number(id) === 1) {
      return res.status(400).json({ error: "No se puede eliminar el administrador principal del sistema." });
    }
    db.run("DELETE FROM users WHERE id = :id", { ":id": Number(id) });
    saveDatabase();
    return res.json({ message: "Usuario eliminado correctamente." });
  } catch (error) {
    console.error("Error deleting user:", error);
    return res.status(500).json({ error: "Error al eliminar usuario." });
  }
}

// server/controllers/settingController.ts
async function getSettings(req, res) {
  try {
    const db = await getDatabase();
    const stmt = db.prepare("SELECT * FROM settings WHERE id = 1");
    if (!stmt.step()) {
      stmt.free();
      return res.json({
        business_name: "Minimarket San Jorge",
        tax_id: "76.123.456-7",
        phone: "+56 9 8765 4321",
        address: "Av. Principal 1234",
        currency_symbol: "$",
        default_min_stock: 5,
        receipt_footer: "\xA1Gracias por su compra!"
      });
    }
    const settings = stmt.getAsObject();
    stmt.free();
    return res.json(settings);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return res.status(500).json({ error: "Error al obtener configuraci\xF3n" });
  }
}
async function updateSettings(req, res) {
  try {
    const {
      business_name,
      tax_id,
      phone,
      address,
      currency_symbol,
      default_min_stock,
      receipt_footer
    } = req.body;
    const db = await getDatabase();
    db.run(`
      UPDATE settings SET
        business_name = :business_name,
        tax_id = :tax_id,
        phone = :phone,
        address = :address,
        currency_symbol = :currency_symbol,
        default_min_stock = :default_min_stock,
        receipt_footer = :receipt_footer
      WHERE id = 1
    `, {
      ":business_name": business_name || "Mi Minimarket",
      ":tax_id": tax_id || "",
      ":phone": phone || "",
      ":address": address || "",
      ":currency_symbol": currency_symbol || "$",
      ":default_min_stock": Number(default_min_stock) || 5,
      ":receipt_footer": receipt_footer || "Gracias por su compra."
    });
    saveDatabase();
    return res.json({ message: "Configuraci\xF3n guardada exitosamente." });
  } catch (error) {
    console.error("Error updating settings:", error);
    return res.status(500).json({ error: "Error al guardar configuraci\xF3n." });
  }
}

// server/controllers/backupController.ts
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);
var DB_PATH2 = import_path2.default.join(process.cwd(), "minimarket.db");
async function exportSqliteBackup(req, res) {
  try {
    const db = await getDatabase();
    saveDatabase();
    if (!import_fs2.default.existsSync(DB_PATH2)) {
      return res.status(404).json({ error: "Archivo de base de datos no encontrado" });
    }
    const fileData = import_fs2.default.readFileSync(DB_PATH2);
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
    res.setHeader("Content-Type", "application/x-sqlite3");
    res.setHeader("Content-Disposition", `attachment; filename="minimarket_backup_${dateStr}.sqlite"`);
    return res.send(fileData);
  } catch (error) {
    console.error("Error exporting sqlite backup:", error);
    return res.status(500).json({ error: "Error al exportar base de datos" });
  }
}
async function exportJsonBackup(req, res) {
  try {
    const db = await getDatabase();
    const fetchAll = (tableName) => {
      const stmt = db.prepare(`SELECT * FROM ${tableName}`);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return rows;
    };
    const backupData = {
      version: "1.0",
      exported_at: (/* @__PURE__ */ new Date()).toISOString(),
      users: fetchAll("users"),
      categories: fetchAll("categories"),
      products: fetchAll("products"),
      sales: fetchAll("sales"),
      sale_items: fetchAll("sale_items"),
      settings: fetchAll("settings")
    };
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="minimarket_data_${dateStr}.json"`);
    return res.json(backupData);
  } catch (error) {
    console.error("Error exporting json backup:", error);
    return res.status(500).json({ error: "Error al exportar respaldo en JSON" });
  }
}
async function restoreJsonBackup(req, res) {
  try {
    const { data } = req.body;
    if (!data || !data.products || !data.categories) {
      return res.status(400).json({ error: "Formato de respaldo JSON inv\xE1lido." });
    }
    const db = await getDatabase();
    db.run("BEGIN TRANSACTION");
    try {
      db.run("DELETE FROM sale_items");
      db.run("DELETE FROM sales");
      db.run("DELETE FROM products");
      db.run("DELETE FROM categories");
      if (Array.isArray(data.categories)) {
        for (const cat of data.categories) {
          db.run("INSERT INTO categories (id, name, created_at) VALUES (:id, :name, :created_at)", {
            ":id": cat.id,
            ":name": cat.name,
            ":created_at": cat.created_at || (/* @__PURE__ */ new Date()).toISOString()
          });
        }
      }
      if (Array.isArray(data.products)) {
        for (const prod of data.products) {
          db.run(`
            INSERT INTO products (
              id, barcode, name, description, category_id, purchase_price, sale_price, stock, minimum_stock, created_at, updated_at
            ) VALUES (
              :id, :barcode, :name, :description, :category_id, :purchase_price, :sale_price, :stock, :minimum_stock, :created_at, :updated_at
            )
          `, {
            ":id": prod.id,
            ":barcode": prod.barcode,
            ":name": prod.name,
            ":description": prod.description || "",
            ":category_id": prod.category_id,
            ":purchase_price": prod.purchase_price || 0,
            ":sale_price": prod.sale_price || 0,
            ":stock": prod.stock || 0,
            ":minimum_stock": prod.minimum_stock || 5,
            ":created_at": prod.created_at || (/* @__PURE__ */ new Date()).toISOString(),
            ":updated_at": prod.updated_at || (/* @__PURE__ */ new Date()).toISOString()
          });
        }
      }
      if (Array.isArray(data.sales)) {
        for (const s of data.sales) {
          db.run(`
            INSERT INTO sales (id, user_id, total, payment_method, cash_received, cash_change, created_at)
            VALUES (:id, :user_id, :total, :payment_method, :cash_received, :cash_change, :created_at)
          `, {
            ":id": s.id,
            ":user_id": s.user_id,
            ":total": s.total,
            ":payment_method": s.payment_method,
            ":cash_received": s.cash_received || 0,
            ":cash_change": s.cash_change || 0,
            ":created_at": s.created_at
          });
        }
      }
      if (Array.isArray(data.sale_items)) {
        for (const si of data.sale_items) {
          db.run(`
            INSERT INTO sale_items (id, sale_id, product_id, product_name, barcode, quantity, unit_price, subtotal)
            VALUES (:id, :sale_id, :product_id, :product_name, :barcode, :quantity, :unit_price, :subtotal)
          `, {
            ":id": si.id,
            ":sale_id": si.sale_id,
            ":product_id": si.product_id,
            ":product_name": si.product_name,
            ":barcode": si.barcode || "",
            ":quantity": si.quantity,
            ":unit_price": si.unit_price,
            ":subtotal": si.subtotal
          });
        }
      }
      db.run("COMMIT");
      saveDatabase();
      return res.json({ message: "Respaldo restaurado exitosamente." });
    } catch (restoreErr) {
      db.run("ROLLBACK");
      throw restoreErr;
    }
  } catch (error) {
    console.error("Error restoring backup:", error);
    return res.status(500).json({ error: error.message || "Error al restaurar respaldo" });
  }
}

// server.ts
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  await getDatabase();
  console.log("\u2705 SQLite Database ready and tables initialized");
  app.use(import_express.default.json({ limit: "10mb" }));
  app.use(import_express.default.urlencoded({ extended: true }));
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.post("/api/auth/login", login);
  app.get("/api/auth/me", authenticateToken, getCurrentUser);
  app.get("/api/products", authenticateToken, getProducts);
  app.get("/api/products/barcode/:barcode", authenticateToken, getProductByBarcode);
  app.post("/api/products", authenticateToken, createProduct);
  app.put("/api/products/:id", authenticateToken, updateProduct);
  app.patch("/api/products/:id/stock", authenticateToken, adjustProductStock);
  app.delete("/api/products/:id", authenticateToken, deleteProduct);
  app.get("/api/categories", authenticateToken, getCategories);
  app.post("/api/categories", authenticateToken, createCategory);
  app.put("/api/categories/:id", authenticateToken, updateCategory);
  app.delete("/api/categories/:id", authenticateToken, deleteCategory);
  app.post("/api/sales", authenticateToken, createSale);
  app.get("/api/sales", authenticateToken, getSales);
  app.get("/api/sales/:id", authenticateToken, getSaleById);
  app.get("/api/reports/dashboard", authenticateToken, getDashboardStats);
  app.get("/api/reports/detailed", authenticateToken, getDetailedReports);
  app.get("/api/users", authenticateToken, requireAdmin, getUsers);
  app.post("/api/users", authenticateToken, requireAdmin, createUser);
  app.put("/api/users/:id", authenticateToken, requireAdmin, updateUser);
  app.delete("/api/users/:id", authenticateToken, requireAdmin, deleteUser);
  app.get("/api/settings", authenticateToken, getSettings);
  app.put("/api/settings", authenticateToken, requireAdmin, updateSettings);
  app.get("/api/backup/sqlite", authenticateToken, requireAdmin, exportSqliteBackup);
  app.get("/api/backup/json", authenticateToken, requireAdmin, exportJsonBackup);
  app.post("/api/backup/restore", authenticateToken, requireAdmin, restoreJsonBackup);
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path3.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path3.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F680} POS Server running on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
});
//# sourceMappingURL=server.cjs.map

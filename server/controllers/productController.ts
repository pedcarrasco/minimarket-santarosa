import { Request, Response } from 'express';
import { getDatabase, saveDatabase } from '../db/database.js';

export async function getProducts(req: Request, res: Response) {
  try {
    const db = await getDatabase();
    const { search, category_id, status } = req.query;

    let sql = `
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params: Record<string, any> = {};

    if (search) {
      sql += ` AND (p.barcode LIKE :search OR LOWER(p.name) LIKE LOWER(:searchName) OR LOWER(p.description) LIKE LOWER(:searchDesc))`;
      params[':search'] = `%${search}%`;
      params[':searchName'] = `%${search}%`;
      params[':searchDesc'] = `%${search}%`;
    }

    if (category_id) {
      sql += ` AND p.category_id = :categoryId`;
      params[':categoryId'] = Number(category_id);
    }

    if (status === 'out_of_stock') {
      sql += ` AND p.stock <= 0`;
    } else if (status === 'low_stock') {
      sql += ` AND p.stock > 0 AND p.stock <= p.minimum_stock`;
    } else if (status === 'available') {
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
    console.error('Error fetching products:', error);
    return res.status(500).json({ error: 'Error al obtener los productos' });
  }
}

export async function getProductByBarcode(req: Request, res: Response) {
  try {
    const { barcode } = req.params;
    if (!barcode) {
      return res.status(400).json({ error: 'Código de barras requerido' });
    }

    const db = await getDatabase();
    const stmt = db.prepare(`
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.barcode = :barcode
    `);
    stmt.bind({ ':barcode': barcode.trim() });

    if (!stmt.step()) {
      stmt.free();
      return res.status(404).json({ error: `Producto con código "${barcode}" no encontrado.` });
    }

    const product = stmt.getAsObject();
    stmt.free();

    return res.json(product);
  } catch (error) {
    console.error('Error finding product by barcode:', error);
    return res.status(500).json({ error: 'Error en la búsqueda del código de barras' });
  }
}

export async function createProduct(req: Request, res: Response) {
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

    if (!barcode || !name || sale_price === undefined) {
      return res.status(400).json({ error: 'Código de barras, nombre y precio de venta son obligatorios.' });
    }

    const cleanBarcode = barcode.trim();
    const cleanName = name.trim();

    const db = await getDatabase();

    // Check if barcode already exists
    const checkStmt = db.prepare('SELECT id FROM products WHERE barcode = :barcode');
    checkStmt.bind({ ':barcode': cleanBarcode });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `El código de barras "${cleanBarcode}" ya está registrado.` });
    }
    checkStmt.free();

    db.run(`
      INSERT INTO products (
        barcode, name, description, image_url, category_id, purchase_price, sale_price, stock, minimum_stock
      ) VALUES (
        :barcode, :name, :description, :image_url, :category_id, :purchase_price, :sale_price, :stock, :minimum_stock
      )
    `, {
      ':barcode': cleanBarcode,
      ':name': cleanName,
      ':description': description || '',
      ':image_url': image_url || '',
      ':category_id': category_id ? Number(category_id) : null,
      ':purchase_price': Number(purchase_price) || 0,
      ':sale_price': Number(sale_price) || 0,
      ':stock': Number(stock) || 0,
      ':minimum_stock': minimum_stock !== undefined ? Number(minimum_stock) : 5
    });

    saveDatabase();

    return res.status(201).json({ message: 'Producto registrado exitosamente.' });
  } catch (error: any) {
    console.error('Error creating product:', error);
    return res.status(500).json({ error: 'Error al registrar el producto' });
  }
}

export async function updateProduct(req: Request, res: Response) {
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

    // Check if barcode already taken by another product
    if (barcode) {
      const checkStmt = db.prepare('SELECT id FROM products WHERE barcode = :barcode AND id != :id');
      checkStmt.bind({ ':barcode': barcode.trim(), ':id': Number(id) });
      if (checkStmt.step()) {
        checkStmt.free();
        return res.status(400).json({ error: `El código de barras "${barcode}" ya pertenece a otro producto.` });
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
      ':id': Number(id),
      ':barcode': barcode.trim(),
      ':name': name.trim(),
      ':description': description || '',
      ':image_url': image_url !== undefined ? image_url : '',
      ':category_id': category_id ? Number(category_id) : null,
      ':purchase_price': Number(purchase_price) || 0,
      ':sale_price': Number(sale_price) || 0,
      ':stock': Number(stock) || 0,
      ':minimum_stock': minimum_stock !== undefined ? Number(minimum_stock) : 5
    });

    saveDatabase();

    return res.json({ message: 'Producto actualizado correctamente.' });
  } catch (error) {
    console.error('Error updating product:', error);
    return res.status(500).json({ error: 'Error al actualizar el producto' });
  }
}

export async function adjustProductStock(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { adjustment, newStock } = req.body;

    const db = await getDatabase();

    if (newStock !== undefined) {
      db.run('UPDATE products SET stock = :stock, updated_at = CURRENT_TIMESTAMP WHERE id = :id', {
        ':stock': Math.max(0, Number(newStock)),
        ':id': Number(id)
      });
    } else if (adjustment !== undefined) {
      db.run('UPDATE products SET stock = MAX(0, stock + :adj), updated_at = CURRENT_TIMESTAMP WHERE id = :id', {
        ':adj': Number(adjustment),
        ':id': Number(id)
      });
    } else {
      return res.status(400).json({ error: 'Debe especificar adjustment o newStock' });
    }

    saveDatabase();
    return res.json({ message: 'Stock actualizado correctamente' });
  } catch (error) {
    console.error('Error adjusting stock:', error);
    return res.status(500).json({ error: 'Error al modificar stock' });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    db.run('DELETE FROM products WHERE id = :id', { ':id': Number(id) });
    saveDatabase();

    return res.json({ message: 'Producto eliminado correctamente.' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return res.status(500).json({ error: 'Error al eliminar el producto' });
  }
}

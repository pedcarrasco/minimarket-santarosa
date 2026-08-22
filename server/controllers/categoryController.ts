import { Request, Response } from 'express';
import { getDatabase, saveDatabase } from '../db/database.js';

export async function getCategories(req: Request, res: Response) {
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
    console.error('Error getting categories:', error);
    return res.status(500).json({ error: 'Error al obtener categorías' });
  }
}

export async function createCategory(req: Request, res: Response) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'El nombre de la categoría es requerido.' });
    }

    const db = await getDatabase();
    const cleanName = name.trim();

    const checkStmt = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(:name)');
    checkStmt.bind({ ':name': cleanName });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `La categoría "${cleanName}" ya existe.` });
    }
    checkStmt.free();

    db.run('INSERT INTO categories (name) VALUES (:name)', { ':name': cleanName });
    saveDatabase();

    return res.status(201).json({ message: 'Categoría creada con éxito.' });
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({ error: 'Error al crear la categoría' });
  }
}

export async function updateCategory(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio.' });
    }

    const cleanName = name.trim();
    const db = await getDatabase();

    const checkStmt = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(:name) AND id != :id');
    checkStmt.bind({ ':name': cleanName, ':id': Number(id) });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `Ya existe otra categoría con el nombre "${cleanName}".` });
    }
    checkStmt.free();

    db.run('UPDATE categories SET name = :name WHERE id = :id', {
      ':name': cleanName,
      ':id': Number(id)
    });
    saveDatabase();

    return res.json({ message: 'Categoría actualizada exitosamente.' });
  } catch (error) {
    console.error('Error updating category:', error);
    return res.status(500).json({ error: 'Error al actualizar categoría' });
  }
}

export async function deleteCategory(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { force } = req.query;
    const db = await getDatabase();

    // Check if products exist in category
    const checkStmt = db.prepare('SELECT COUNT(*) as count FROM products WHERE category_id = :id');
    checkStmt.bind({ ':id': Number(id) });
    let productCount = 0;
    if (checkStmt.step()) {
      productCount = Number(checkStmt.getAsObject().count);
    }
    checkStmt.free();

    if (productCount > 0 && force !== 'true') {
      return res.status(400).json({
        hasProducts: true,
        productCount,
        error: `Esta categoría contiene ${productCount} producto(s). ¿Desea eliminarla y desvincular los productos?`
      });
    }

    db.run('UPDATE products SET category_id = NULL WHERE category_id = :id', { ':id': Number(id) });
    db.run('DELETE FROM categories WHERE id = :id', { ':id': Number(id) });
    saveDatabase();

    return res.json({ message: 'Categoría eliminada con éxito.' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({ error: 'Error al eliminar categoría' });
  }
}

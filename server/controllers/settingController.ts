import { Request, Response } from 'express';
import { getDatabase, saveDatabase } from '../db/database.js';

export async function getSettings(req: Request, res: Response) {
  try {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM settings WHERE id = 1');
    if (!stmt.step()) {
      stmt.free();
      return res.json({
        business_name: 'Minimarket San Jorge',
        tax_id: '76.123.456-7',
        phone: '+56 9 8765 4321',
        address: 'Av. Principal 1234',
        currency_symbol: '$',
        default_min_stock: 5,
        receipt_footer: '¡Gracias por su compra!'
      });
    }
    const settings = stmt.getAsObject();
    stmt.free();
    return res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return res.status(500).json({ error: 'Error al obtener configuración' });
  }
}

export async function updateSettings(req: Request, res: Response) {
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
      ':business_name': business_name || 'Mi Minimarket',
      ':tax_id': tax_id || '',
      ':phone': phone || '',
      ':address': address || '',
      ':currency_symbol': currency_symbol || '$',
      ':default_min_stock': Number(default_min_stock) || 5,
      ':receipt_footer': receipt_footer || 'Gracias por su compra.'
    });

    saveDatabase();
    return res.json({ message: 'Configuración guardada exitosamente.' });
  } catch (error) {
    console.error('Error updating settings:', error);
    return res.status(500).json({ error: 'Error al guardar configuración.' });
  }
}

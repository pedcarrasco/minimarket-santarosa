import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getDatabase, saveDatabase } from '../db/database.js';

export async function getUsers(req: Request, res: Response) {
  try {
    const db = await getDatabase();
    const stmt = db.prepare('SELECT id, username, name, role, created_at FROM users ORDER BY id ASC');
    const users = [];
    while (stmt.step()) {
      users.push(stmt.getAsObject());
    }
    stmt.free();
    return res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ error: 'Error al obtener los usuarios' });
  }
}

export async function createUser(req: Request, res: Response) {
  try {
    const { username, password, name, role } = req.body;

    if (!username || !password || !name || !role) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    }

    if (!['ADMINISTRADOR', 'VENDEDOR'].includes(role)) {
      return res.status(400).json({ error: 'Rol inválido. Debe ser ADMINISTRADOR o VENDEDOR.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const db = await getDatabase();

    const checkStmt = db.prepare('SELECT id FROM users WHERE LOWER(username) = :username');
    checkStmt.bind({ ':username': cleanUsername });
    if (checkStmt.step()) {
      checkStmt.free();
      return res.status(400).json({ error: `El nombre de usuario "${cleanUsername}" ya está en uso.` });
    }
    checkStmt.free();

    const passwordHash = bcrypt.hashSync(password, 10);

    db.run(`
      INSERT INTO users (username, password_hash, name, role)
      VALUES (:username, :password_hash, :name, :role)
    `, {
      ':username': cleanUsername,
      ':password_hash': passwordHash,
      ':name': name.trim(),
      ':role': role
    });

    saveDatabase();
    return res.status(201).json({ message: 'Usuario creado exitosamente.' });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({ error: 'Error al registrar usuario.' });
  }
}

export async function updateUser(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { name, role, password } = req.body;

    const db = await getDatabase();

    if (password && password.trim()) {
      const passwordHash = bcrypt.hashSync(password.trim(), 10);
      db.run(`
        UPDATE users 
        SET name = :name, role = :role, password_hash = :password_hash
        WHERE id = :id
      `, {
        ':name': name.trim(),
        ':role': role,
        ':password_hash': passwordHash,
        ':id': Number(id)
      });
    } else {
      db.run(`
        UPDATE users 
        SET name = :name, role = :role
        WHERE id = :id
      `, {
        ':name': name.trim(),
        ':role': role,
        ':id': Number(id)
      });
    }

    saveDatabase();
    return res.json({ message: 'Usuario actualizado correctamente.' });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({ error: 'Error al actualizar usuario.' });
  }
}

export async function deleteUser(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const db = await getDatabase();

    // Prevent deleting user ID 1 (default admin) or last admin
    if (Number(id) === 1) {
      return res.status(400).json({ error: 'No se puede eliminar el administrador principal del sistema.' });
    }

    db.run('DELETE FROM users WHERE id = :id', { ':id': Number(id) });
    saveDatabase();

    return res.json({ message: 'Usuario eliminado correctamente.' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({ error: 'Error al eliminar usuario.' });
  }
}

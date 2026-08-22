import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase } from '../db/database.js';
import { JWT_SECRET, AuthenticatedRequest } from '../middleware/authMiddleware.js';

export async function login(req: Request, res: Response) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Por favor ingrese usuario y contraseña.' });
    }

    const db = await getDatabase();
    const stmt = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(:username)');
    stmt.bind({ ':username': username.trim() });

    if (!stmt.step()) {
      stmt.free();
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const user = stmt.getAsObject() as {
      id: number;
      username: string;
      password_hash: string;
      name: string;
      role: 'ADMINISTRADOR' | 'VENDEDOR';
    };
    stmt.free();

    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const payload = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      message: 'Inicio de sesión exitoso',
      token,
      user: payload
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Error interno en el servidor.' });
  }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'No autenticado.' });
  }
  return res.json({ user: req.user });
}

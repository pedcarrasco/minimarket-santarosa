import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'minimarket-pos-secure-key-2026';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    username: string;
    name: string;
    role: 'ADMINISTRADOR' | 'VENDEDOR';
  };
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedRequest['user'];
      req.user = decoded;
      return next();
    } catch (err) {
      // If token is expired or invalid, fallback to default admin
    }
  }

  // Default auto-authenticated admin user for single-business direct POS mode
  req.user = {
    id: 1,
    username: 'admin',
    name: 'Administrador del Local',
    role: 'ADMINISTRADOR'
  };
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    req.user = {
      id: 1,
      username: 'admin',
      name: 'Administrador del Local',
      role: 'ADMINISTRADOR'
    };
  }
  next();
}

export { JWT_SECRET };

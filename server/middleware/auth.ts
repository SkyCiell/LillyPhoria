import type { NextFunction, Request, Response } from 'express';
import type mysql from 'mysql2/promise';
import { getPool } from '../config/db.js';
import { toIsoString } from '../lib/errors.js';
import { verifyAuthToken } from '../lib/security.js';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  student_number: string | null;
  role: 'admin' | 'student';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

export const AUTH_COOKIE_NAME = 'lillyphoria_token';

export function extractRequestToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    return bearer.length > 0 ? bearer : null;
  }

  return null;
}

export function mapUserRow(row: mysql.RowDataPacket): AuthUser {
  return {
    id: Number(row.id),
    full_name: String(row.full_name),
    email: String(row.email),
    student_number: row.student_number ? String(row.student_number) : null,
    role: row.role === 'admin' ? 'admin' : 'student',
    is_active: Boolean(row.is_active),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const token = extractRequestToken(req);
  if (!token) return null;

  const decoded = verifyAuthToken(token);
  if (!decoded) return null;

  const userId = Number(decoded.sub);
  if (!Number.isInteger(userId) || userId <= 0) return null;

  const [rows] = await getPool().query<mysql.RowDataPacket[]>(
    `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [userId]
  );

  const row = rows[0];
  if (!row || !row.is_active) return null;

  return mapUserRow(row);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await resolveAuthUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res
      .status(403)
      .json({ error: 'Administrator privileges are required for this action.' });
    return;
  }
  next();
}

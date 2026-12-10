import { Router, type Response } from 'express';
import type mysql from 'mysql2/promise';
import { getPool } from '../config/db.js';
import { getMysqlHttpError } from '../lib/errors.js';
import {
  hashPassword,
  signAuthToken,
  verifyPassword,
} from '../lib/security.js';
import {
  AUTH_COOKIE_NAME,
  mapUserRow,
  requireAuth,
  resolveAuthUser,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const authRouter = Router();

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

authRouter.get('/me', async (req, res, next) => {
  try {
    const user = await resolveAuthUser(req);
    res.json({ profile: user });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, password_hash, student_number, role, is_active, created_at, updated_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    const row = rows[0];
    if (!row || !verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!row.is_active) {
      res.status(403).json({
        error: 'This account has been deactivated. Contact a librarian.',
      });
      return;
    }

    const user = mapUserRow(row);
    const token = signAuthToken(String(user.id), user.role);
    setAuthCookie(res, token);

    res.json({ profile: user });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Sign in failed.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

authRouter.post('/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const studentNumberRaw = String(req.body?.studentNumber ?? '').trim();
    const studentNumber = studentNumberRaw.length > 0 ? studentNumberRaw : null;
    const password = String(req.body?.password ?? '');

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!email.includes('@')) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const passwordHash = hashPassword(password);

    // Public registration always assigns 'student' to prevent privilege escalation
    const [result] = await getPool().query<mysql.ResultSetHeader>(
      `INSERT INTO users (full_name, email, password_hash, student_number, role, is_active)
       VALUES (?, ?, ?, ?, 'student', TRUE)`,
      [fullName, email, passwordHash, studentNumber]
    );

    const newId = Number(result.insertId);
    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users
       WHERE id = ?`,
      [newId]
    );

    const user = mapUserRow(rows[0]!);
    const token = signAuthToken(String(user.id), 'student');
    setAuthCookie(res, token);

    res.status(201).json({ profile: user });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Registration failed.');
    if (mapped.status === 409) {
      const msg = mapped.message.includes('student_number')
        ? 'This student number is already registered.'
        : 'An account with this email address is already registered.';
      res.status(409).json({ error: msg });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

authRouter.patch('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const studentNumberRaw = req.body?.studentNumber;
    const studentNumber =
      studentNumberRaw === undefined
        ? req.authUser!.student_number
        : String(studentNumberRaw ?? '').trim() || null;

    if (fullName.length < 2 || fullName.length > 150) {
      res
        .status(400)
        .json({ error: 'Full name must be between 2 and 150 characters.' });
      return;
    }

    const userId = req.authUser!.id;
    await getPool().query(
      `UPDATE users SET full_name = ?, student_number = ? WHERE id = ?`,
      [fullName, studentNumber, userId]
    );

    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users
       WHERE id = ?`,
      [userId]
    );

    res.json({ profile: mapUserRow(rows[0]!) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to update profile details.');
    if (mapped.status === 409) {
      res
        .status(409)
        .json({ error: 'This student number is already assigned to another member.' });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

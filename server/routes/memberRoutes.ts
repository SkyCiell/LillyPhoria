import { Router } from 'express';
import type mysql from 'mysql2/promise';
import { getPool, withTransaction } from '../config/db.js';
import { getMysqlHttpError } from '../lib/errors.js';
import { hashPassword } from '../lib/security.js';
import {
  mapUserRow,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { mapTransactionRow } from './transactionRoutes.js';

export const memberRouter = Router();

memberRouter.use(requireAuth, requireAdmin);

memberRouter.get('/', async (req, res) => {
  try {
    const search = String(req.query.search ?? '').trim();
    const role = String(req.query.role ?? 'all').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize ?? 10)));
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search.length > 0) {
      const like = `%${search}%`;
      conditions.push(
        '(u.full_name LIKE ? OR u.email LIKE ? OR u.student_number LIKE ?)'
      );
      params.push(like, like, like);
    }

    if (role === 'admin' || role === 'student') {
      conditions.push('u.role = ?');
      params.push(role);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const pool = getPool();
    const [countRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM users u ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.student_number,
        u.role,
        u.is_active,
        u.created_at,
        u.updated_at,
        SUM(CASE WHEN t.status = 'borrowed' THEN 1 ELSE 0 END) AS active_loans_count,
        COUNT(t.id) AS total_transactions_count
       FROM users u
       LEFT JOIN transactions t ON t.user_id = u.id
       ${whereSql}
       GROUP BY u.id, u.full_name, u.email, u.student_number, u.role, u.is_active, u.created_at, u.updated_at
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({
      data: rows.map((row) => ({
        ...mapUserRow(row),
        activeLoansCount: Number(row.active_loans_count ?? 0),
        totalTransactionsCount: Number(row.total_transactions_count ?? 0),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load library members.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

memberRouter.get('/all', async (_req, res) => {
  try {
    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users
       WHERE is_active = TRUE
       ORDER BY full_name ASC`
    );
    res.json({ data: rows.map(mapUserRow) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load member directory.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

memberRouter.get('/:id/history', async (req, res) => {
  try {
    const memberId = Number(req.params.id);
    const pool = getPool();

    const [userRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [memberId]
    );

    if (!userRows[0]) {
      res.status(404).json({ error: 'Member record was not found.' });
      return;
    }

    const [txRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT
        t.id, t.user_id, t.book_id,
        DATE_FORMAT(t.borrowing_date, '%Y-%m-%d') AS borrowing_date,
        DATE_FORMAT(t.due_date, '%Y-%m-%d') AS due_date,
        DATE_FORMAT(t.return_date, '%Y-%m-%d') AS return_date,
        t.status, t.created_at, t.updated_at,
        (t.status = 'borrowed' AND t.due_date < CURDATE()) AS is_overdue,
        (t.status = 'returned' AND t.return_date IS NOT NULL AND t.due_date IS NOT NULL AND t.return_date > t.due_date) AS is_returned_late,
        u.full_name AS user_full_name, u.email AS user_email, u.student_number AS user_student_number, u.role AS user_role,
        b.isbn AS book_isbn, b.title AS book_title, b.author AS book_author,
        bt.name AS book_type_name, b.cover_url AS book_cover_url,
        b.available_stock AS book_available_stock, b.stock AS book_stock
       FROM transactions t
       JOIN users u ON u.id = t.user_id
       JOIN books b ON b.id = t.book_id
       JOIN book_types bt ON bt.id = b.type_id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC`,
      [memberId]
    );

    res.json({
      profile: mapUserRow(userRows[0]),
      transactions: txRows.map(mapTransactionRow),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to load member borrowing history.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

memberRouter.post('/', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const studentNumberRaw = String(req.body?.studentNumber ?? '').trim();
    const studentNumber = studentNumberRaw.length > 0 ? studentNumberRaw : null;
    const password = String(req.body?.password ?? '');
    const role = req.body?.role === 'admin' ? 'admin' : 'student';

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

    const [result] = await getPool().query<mysql.ResultSetHeader>(
      `INSERT INTO users (full_name, email, password_hash, student_number, role, is_active)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [fullName, email, passwordHash, studentNumber, role]
    );

    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({ data: mapUserRow(rows[0]!) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to add member account.');
    if (mapped.status === 409) {
      const msg = mapped.message.includes('student_number')
        ? 'A member with this student number already exists.'
        : 'A library member with this email already exists.';
      res.status(409).json({ error: msg });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

memberRouter.put('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const fullName = String(req.body?.fullName ?? '').trim();
    const studentNumberRaw = String(req.body?.studentNumber ?? '').trim();
    const studentNumber = studentNumberRaw.length > 0 ? studentNumberRaw : null;
    const role = req.body?.role === 'admin' ? 'admin' : 'student';
    const isActive =
      req.body?.isActive === undefined ? true : Boolean(req.body.isActive);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    if (targetId === req.authUser!.id && (role !== 'admin' || !isActive)) {
      res.status(400).json({
        error: 'You cannot demote or deactivate your own administrator account.',
      });
      return;
    }

    const [result] = await getPool().query<mysql.ResultSetHeader>(
      `UPDATE users
       SET full_name = ?, student_number = ?, role = ?, is_active = ?
       WHERE id = ?`,
      [fullName, studentNumber, role, isActive, targetId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Member profile not found.' });
      return;
    }

    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, full_name, email, student_number, role, is_active, created_at, updated_at
       FROM users WHERE id = ?`,
      [targetId]
    );

    res.json({ data: mapUserRow(rows[0]!) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to update member details.');
    if (mapped.status === 409) {
      res.status(409).json({
        error: 'This student number is already assigned to another member.',
      });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

memberRouter.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.authUser!.id) {
      res.status(400).json({
        error: 'You cannot delete your own active administrator account.',
      });
      return;
    }

    await withTransaction(async (conn) => {
      const [txRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS tx_count
         FROM transactions
         WHERE user_id = ?
         FOR UPDATE`,
        [targetId]
      );

      if (Number(txRows[0]?.tx_count ?? 0) > 0) {
        const err = new Error(
          'Member has borrowing transaction records and cannot be deleted. Use Edit -> Inactive to revoke access instead.'
        );
        (err as { statusCode?: number }).statusCode = 409;
        throw err;
      }

      const [result] = await conn.query<mysql.ResultSetHeader>(
        `DELETE FROM users WHERE id = ?`,
        [targetId]
      );

      if (result.affectedRows === 0) {
        const err = new Error('Member profile not found.');
        (err as { statusCode?: number }).statusCode = 404;
        throw err;
      }
    });

    res.json({ ok: true });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      error instanceof Error
    ) {
      res.status(Number((error as { statusCode: number }).statusCode)).json({
        error: error.message,
      });
      return;
    }
    const mapped = getMysqlHttpError(error, 'Failed to delete member account.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

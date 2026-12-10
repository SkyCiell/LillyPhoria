import { Router } from 'express';
import type mysql from 'mysql2/promise';
import { getPool, withTransaction } from '../config/db.js';
import {
  formatMysqlDateField,
  getMysqlHttpError,
  toIsoString,
  toMysqlDateOnly,
} from '../lib/errors.js';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const transactionRouter = Router();

const TX_SELECT = `
  SELECT
    t.id,
    t.user_id,
    t.book_id,
    DATE_FORMAT(t.borrowing_date, '%Y-%m-%d') AS borrowing_date,
    DATE_FORMAT(t.due_date, '%Y-%m-%d') AS due_date,
    DATE_FORMAT(t.return_date, '%Y-%m-%d') AS return_date,
    t.status,
    t.created_at,
    t.updated_at,
    (t.status = 'borrowed' AND t.due_date < CURDATE()) AS is_overdue,
    (t.status = 'returned' AND t.return_date IS NOT NULL AND t.due_date IS NOT NULL AND t.return_date > t.due_date) AS is_returned_late,
    u.full_name AS user_full_name,
    u.email AS user_email,
    u.student_number AS user_student_number,
    u.role AS user_role,
    b.isbn AS book_isbn,
    b.title AS book_title,
    b.author AS book_author,
    bt.name AS book_type_name,
    b.cover_url AS book_cover_url,
    b.available_stock AS book_available_stock,
    b.stock AS book_stock
  FROM transactions t
  JOIN users u ON u.id = t.user_id
  JOIN books b ON b.id = t.book_id
  JOIN book_types bt ON bt.id = b.type_id
`;

export function mapTransactionRow(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    book_id: Number(row.book_id),
    borrowing_date: formatMysqlDateField(row.borrowing_date),
    due_date: formatMysqlDateField(row.due_date),
    return_date: formatMysqlDateField(row.return_date),
    status: String(row.status) as 'pending' | 'borrowed' | 'returned' | 'rejected',
    is_overdue: Boolean(row.is_overdue),
    is_returned_late: Boolean(row.is_returned_late),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
    user: {
      id: Number(row.user_id),
      full_name: String(row.user_full_name),
      email: String(row.user_email),
      student_number: row.user_student_number
        ? String(row.user_student_number)
        : null,
      role: row.user_role === 'admin' ? ('admin' as const) : ('student' as const),
    },
    book: {
      id: Number(row.book_id),
      isbn: row.book_isbn ? String(row.book_isbn) : null,
      title: String(row.book_title),
      author: String(row.book_author),
      type_name: String(row.book_type_name),
      cover_url: row.book_cover_url ? String(row.book_cover_url) : null,
      available_stock: Number(row.book_available_stock),
      stock: Number(row.book_stock),
    },
  };
}

async function fetchTransactionById(txId: number) {
  const [rows] = await getPool().query<mysql.RowDataPacket[]>(
    `${TX_SELECT} WHERE t.id = ? LIMIT 1`,
    [txId]
  );
  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

transactionRouter.use(requireAuth);

// Student: active transaction check for a single book
transactionRouter.get(
  '/my/book/:bookId',
  async (req: AuthenticatedRequest, res) => {
    try {
      const bookId = Number(req.params.bookId);
      const [rows] = await getPool().query<mysql.RowDataPacket[]>(
        `${TX_SELECT}
         WHERE t.user_id = ? AND t.book_id = ?
           AND t.status IN ('pending', 'borrowed')
         LIMIT 1`,
        [req.authUser!.id, bookId]
      );

      res.json({
        data: rows[0] ? mapTransactionRow(rows[0]) : null,
      });
    } catch (error) {
      const mapped = getMysqlHttpError(
        error,
        'Failed to check borrowing status.'
      );
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// Student: paginated personal transactions
transactionRouter.get('/my', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const search = String(req.query.search ?? '').trim();
    const status = String(req.query.status ?? 'all').trim();
    const overdueOnly = req.query.overdueOnly === 'true';
    const sortBy = String(req.query.sortBy ?? 'created_desc').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.max(
      1,
      Math.min(50, Number(req.query.pageSize ?? 10))
    );
    const offset = (page - 1) * pageSize;

    const conditions: string[] = ['t.user_id = ?'];
    const params: Array<string | number> = [userId];

    if (search.length > 0) {
      const like = `%${search}%`;
      conditions.push('(b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ?)');
      params.push(like, like, like);
    }

    if (status === 'active') {
      conditions.push("t.status IN ('pending', 'borrowed')");
    } else if (status === 'overdue') {
      conditions.push("t.status = 'borrowed' AND t.due_date < CURDATE()");
    } else if (status && status !== 'all') {
      conditions.push('t.status = ?');
      params.push(status);
    }

    if (overdueOnly) {
      conditions.push("t.status = 'borrowed' AND t.due_date < CURDATE()");
    }

    const whereSql = `WHERE ${conditions.join(' AND ')}`;

    let orderSql = 'ORDER BY t.created_at DESC';
    switch (sortBy) {
      case 'created_asc':
        orderSql = 'ORDER BY t.created_at ASC';
        break;
      case 'due_asc':
        orderSql = 'ORDER BY t.due_date ASC';
        break;
      case 'due_desc':
        orderSql = 'ORDER BY t.due_date DESC';
        break;
      case 'borrowing_desc':
        orderSql = 'ORDER BY t.borrowing_date DESC';
        break;
      default:
        orderSql = 'ORDER BY t.created_at DESC';
        break;
    }

    const pool = getPool();
    const [countRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM transactions t
       JOIN books b ON b.id = t.book_id
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `${TX_SELECT} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({
      data: rows.map(mapTransactionRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to load your borrowing transactions.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Student: submit borrow request via sp_request_borrow
transactionRouter.post('/request', async (req: AuthenticatedRequest, res) => {
  try {
    const bookId = Number(req.body?.bookId);
    const dueDateRaw = String(req.body?.dueDate ?? '').trim();

    if (!Number.isInteger(bookId) || bookId <= 0 || !dueDateRaw) {
      res.status(400).json({ error: 'Book ID and due date are required.' });
      return;
    }

    const mysqlDue = toMysqlDateOnly(dueDateRaw);
    const pool = getPool();
    const conn = await pool.getConnection();

    let newTxId = 0;
    try {
      await conn.query('CALL sp_request_borrow(?, ?, ?, @new_tx_id)', [
        req.authUser!.id,
        bookId,
        mysqlDue,
      ]);
      const [idRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT @new_tx_id AS new_id'
      );
      newTxId = Number(idRows[0]?.new_id ?? 0);
    } finally {
      conn.release();
    }

    const created = await fetchTransactionById(newTxId);
    res.status(201).json({ data: created });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to submit borrow request.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Student/Admin: cancel pending borrow request
transactionRouter.delete(
  '/:id/cancel',
  async (req: AuthenticatedRequest, res) => {
    try {
      const txId = Number(req.params.id);
      const caller = req.authUser!;

      await withTransaction(async (conn) => {
        const [rows] = await conn.query<mysql.RowDataPacket[]>(
          `SELECT id, user_id, status FROM transactions WHERE id = ? FOR UPDATE`,
          [txId]
        );
        const row = rows[0];
        if (!row) {
          const err = new Error('Transaction not found.');
          (err as { statusCode?: number }).statusCode = 404;
          throw err;
        }
        if (Number(row.user_id) !== caller.id && caller.role !== 'admin') {
          const err = new Error('Not authorized to cancel this request.');
          (err as { statusCode?: number }).statusCode = 403;
          throw err;
        }
        if (String(row.status) !== 'pending') {
          const err = new Error('Only pending requests can be cancelled.');
          (err as { statusCode?: number }).statusCode = 400;
          throw err;
        }
        await conn.query(`DELETE FROM transactions WHERE id = ?`, [txId]);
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
      const mapped = getMysqlHttpError(
        error,
        'Failed to cancel borrow request.'
      );
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// Student/Admin: return borrowed book via sp_return_book
transactionRouter.post(
  '/:id/return',
  async (req: AuthenticatedRequest, res) => {
    try {
      const txId = Number(req.params.id);
      const caller = req.authUser!;

      await getPool().query('CALL sp_return_book(?, ?, ?)', [
        txId,
        caller.id,
        caller.role === 'admin' ? 1 : 0,
      ]);

      const updated = await fetchTransactionById(txId);
      res.json({ data: updated });
    } catch (error) {
      const mapped = getMysqlHttpError(error, 'Failed to record book return.');
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// Admin: paginated, searchable transactions across members and books
transactionRouter.get('/', requireAdmin, async (req, res) => {
  try {
    const search = String(req.query.search ?? '').trim();
    const status = String(req.query.status ?? 'all').trim();
    const overdueOnly = req.query.overdueOnly === 'true';
    const sortBy = String(req.query.sortBy ?? 'created_desc').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.max(
      1,
      Math.min(50, Number(req.query.pageSize ?? 10))
    );
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search.length > 0) {
      const like = `%${search}%`;
      conditions.push(
        '(b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ? OR u.full_name LIKE ? OR u.email LIKE ? OR u.student_number LIKE ?)'
      );
      params.push(like, like, like, like, like, like);
    }

    if (status === 'active') {
      conditions.push("t.status IN ('pending', 'borrowed')");
    } else if (status === 'overdue') {
      conditions.push("t.status = 'borrowed' AND t.due_date < CURDATE()");
    } else if (status && status !== 'all') {
      conditions.push('t.status = ?');
      params.push(status);
    }

    if (overdueOnly) {
      conditions.push("t.status = 'borrowed' AND t.due_date < CURDATE()");
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderSql = 'ORDER BY t.created_at DESC';
    switch (sortBy) {
      case 'created_asc':
        orderSql = 'ORDER BY t.created_at ASC';
        break;
      case 'due_asc':
        orderSql = 'ORDER BY t.due_date ASC';
        break;
      case 'due_desc':
        orderSql = 'ORDER BY t.due_date DESC';
        break;
      case 'borrowing_desc':
        orderSql = 'ORDER BY t.borrowing_date DESC';
        break;
      default:
        orderSql = 'ORDER BY t.created_at DESC';
        break;
    }

    const pool = getPool();
    const [countRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM transactions t
       JOIN users u ON u.id = t.user_id
       JOIN books b ON b.id = t.book_id
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `${TX_SELECT} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({
      data: rows.map(mapTransactionRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to load circulation records.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Admin: direct walk-in borrowing
transactionRouter.post('/direct', requireAdmin, async (req, res) => {
  try {
    const userId = Number(req.body?.userId);
    const bookId = Number(req.body?.bookId);
    const dueDateRaw = String(req.body?.dueDate ?? '').trim();

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      !Number.isInteger(bookId) ||
      bookId <= 0 ||
      !dueDateRaw
    ) {
      res
        .status(400)
        .json({ error: 'Valid member, book, and due date are required.' });
      return;
    }

    const mysqlDue = toMysqlDateOnly(dueDateRaw);
    const conn = await getPool().getConnection();
    let newTxId = 0;

    try {
      await conn.query('CALL sp_admin_create_borrowing(?, ?, ?, @new_tx_id)', [
        userId,
        bookId,
        mysqlDue,
      ]);
      const [idRows] = await conn.query<mysql.RowDataPacket[]>(
        'SELECT @new_tx_id AS new_id'
      );
      newTxId = Number(idRows[0]?.new_id ?? 0);
    } finally {
      conn.release();
    }

    const created = await fetchTransactionById(newTxId);
    res.status(201).json({ data: created });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to issue direct borrowing transaction.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Admin: approve pending request
transactionRouter.post('/:id/approve', requireAdmin, async (req, res) => {
  try {
    const txId = Number(req.params.id);
    const dueDateRaw = req.body?.dueDate ? String(req.body.dueDate) : null;
    const mysqlDue = dueDateRaw ? toMysqlDateOnly(dueDateRaw) : null;

    await getPool().query('CALL sp_approve_borrow(?, ?)', [txId, mysqlDue]);

    const updated = await fetchTransactionById(txId);
    res.json({ data: updated });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to approve borrowing request.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Admin: reject pending request
transactionRouter.post('/:id/reject', requireAdmin, async (req, res) => {
  try {
    const txId = Number(req.params.id);
    await getPool().query('CALL sp_reject_borrow(?)', [txId]);

    const updated = await fetchTransactionById(txId);
    res.json({ data: updated });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to reject borrowing request.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Admin: live dashboard metrics, charts, and priority queues
transactionRouter.get('/admin/summary', requireAdmin, async (_req, res) => {
  try {
    const pool = getPool();

    const [booksRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT b.id, bt.name AS type_name, b.stock, b.available_stock
       FROM books b
       JOIN book_types bt ON bt.id = b.type_id`
    );
    const [memberRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS member_count FROM users WHERE role = 'student'`
    );
    const [txRows] = await pool.query<mysql.RowDataPacket[]>(
      `${TX_SELECT} ORDER BY t.created_at DESC`
    );

    let totalCopies = 0;
    let availableCopies = 0;
    const typeMap = new Map<
      string,
      {
        category: string;
        bookCount: number;
        totalCopies: number;
        availableCopies: number;
      }
    >();

    for (const book of booksRows) {
      const stock = Number(book.stock ?? 0);
      const avail = Number(book.available_stock ?? 0);
      const typeName = String(book.type_name);
      totalCopies += stock;
      availableCopies += avail;

      const entry = typeMap.get(typeName) ?? {
        category: typeName,
        bookCount: 0,
        totalCopies: 0,
        availableCopies: 0,
      };
      entry.bookCount += 1;
      entry.totalCopies += stock;
      entry.availableCopies += avail;
      typeMap.set(typeName, entry);
    }

    const mappedTxs = txRows.map(mapTransactionRow);

    let currentlyBorrowed = 0;
    let overdueCount = 0;
    let pendingCount = 0;
    let returnedCount = 0;
    let lateReturnsCount = 0;

    const pendingTransactions: ReturnType<typeof mapTransactionRow>[] = [];
    const overdueTransactions: ReturnType<typeof mapTransactionRow>[] = [];

    for (const tx of mappedTxs) {
      if (tx.status === 'borrowed') {
        currentlyBorrowed += 1;
        if (tx.is_overdue) {
          overdueCount += 1;
          overdueTransactions.push(tx);
        }
      } else if (tx.status === 'pending') {
        pendingCount += 1;
        pendingTransactions.push(tx);
      } else if (tx.status === 'returned') {
        returnedCount += 1;
        if (tx.is_returned_late) {
          lateReturnsCount += 1;
        }
      }
    }

    const now = new Date();
    const labelFormatter = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
    });

    const circulationTrend: Array<{
      date: string;
      label: string;
      borrowed: number;
      returned: number;
    }> = [];
    const dayMap = new Map<
      string,
      { date: string; label: string; borrowed: number; returned: number }
    >();

    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - offset);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const pt = {
        date: key,
        label: labelFormatter.format(d),
        borrowed: 0,
        returned: 0,
      };
      circulationTrend.push(pt);
      dayMap.set(key, pt);
    }

    for (const tx of mappedTxs) {
      if (
        tx.status !== 'pending' &&
        tx.status !== 'rejected' &&
        tx.borrowing_date
      ) {
        const pt = dayMap.get(tx.borrowing_date);
        if (pt) pt.borrowed += 1;
      }
      if (tx.status === 'returned' && tx.return_date) {
        const pt = dayMap.get(tx.return_date);
        if (pt) pt.returned += 1;
      }
    }

    res.json({
      totalBooks: booksRows.length,
      totalCopies,
      availableCopies,
      totalMembers: Number(memberRows[0]?.member_count ?? 0),
      currentlyBorrowed,
      overdueCount,
      pendingCount,
      returnedCount,
      lateReturnsCount,
      recentTransactions: mappedTxs.slice(0, 8),
      pendingTransactions: pendingTransactions.slice(0, 6),
      overdueTransactions: overdueTransactions.slice(0, 6),
      circulationTrend,
      categoryDistribution: Array.from(typeMap.values()).sort(
        (a, b) => b.totalCopies - a.totalCopies
      ),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(
      error,
      'Failed to compile admin dashboard summary.'
    );
    res.status(mapped.status).json({ error: mapped.message });
  }
});

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import type mysql from 'mysql2/promise';
import { getPool, withTransaction } from '../config/db.js';
import { getMysqlHttpError, toIsoString } from '../lib/errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const bookRouter = Router();

const UPLOAD_DIR = process.env.VERCEL
  ? '/tmp/uploads/covers'
  : path.resolve(process.cwd(), 'uploads/covers');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_EXT[file.mimetype] ?? 'png';
      cb(null, `${crypto.randomUUID()}.${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_EXT[file.mimetype]) {
      cb(new Error('Please upload a JPG, PNG, WebP, or SVG image.'));
      return;
    }
    cb(null, true);
  },
});

const BOOK_SELECT = `
  SELECT
    b.id,
    b.series_id,
    b.type_id,
    b.volume_number,
    b.title,
    b.author,
    b.illustrator,
    b.publisher,
    b.release_year,
    b.synopsis,
    b.cover_url,
    b.isbn,
    b.age_rating,
    b.stock,
    b.available_stock,
    b.created_at,
    b.updated_at,
    bt.name AS type_name,
    s.title AS series_title,
    bgd.genres AS genre_names,
    GROUP_CONCAT(DISTINCT bg.genre_id ORDER BY bg.genre_id SEPARATOR ',') AS genre_ids
  FROM books b
  JOIN book_types bt ON bt.id = b.type_id
  LEFT JOIN book_series s ON s.id = b.series_id
  LEFT JOIN book_genre_details bgd ON bgd.book_id = b.id
  LEFT JOIN book_genres bg ON bg.book_id = b.id
`;

function mapBook(row: mysql.RowDataPacket) {
  const genreNamesRaw = row.genre_names ? String(row.genre_names) : '';
  const genreIdsRaw = row.genre_ids ? String(row.genre_ids) : '';

  return {
    id: Number(row.id),
    series_id: row.series_id ? Number(row.series_id) : null,
    series_title: row.series_title ? String(row.series_title) : null,
    type_id: Number(row.type_id),
    type_name: String(row.type_name),
    volume_number: Number(row.volume_number ?? 1),
    title: String(row.title),
    author: String(row.author),
    illustrator: row.illustrator ? String(row.illustrator) : null,
    publisher: row.publisher ? String(row.publisher) : null,
    release_year: row.release_year ? Number(row.release_year) : null,
    synopsis: row.synopsis ? String(row.synopsis) : '',
    cover_url: row.cover_url ? String(row.cover_url) : null,
    isbn: row.isbn ? String(row.isbn) : null,
    age_rating: row.age_rating ? String(row.age_rating) : null,
    stock: Number(row.stock),
    available_stock: Number(row.available_stock),
    genres: genreNamesRaw
      ? genreNamesRaw
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean)
      : [],
    genre_ids: genreIdsRaw
      ? genreIdsRaw
          .split(',')
          .map((id) => Number(id))
          .filter((n) => Number.isInteger(n) && n > 0)
      : [],
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

async function fetchSingleBook(bookId: number) {
  const [rows] = await getPool().query<mysql.RowDataPacket[]>(
    `${BOOK_SELECT}
     WHERE b.id = ?
     GROUP BY b.id, b.series_id, b.type_id, b.volume_number, b.title, b.author,
              b.illustrator, b.publisher, b.release_year, b.synopsis, b.cover_url,
              b.isbn, b.age_rating, b.stock, b.available_stock, b.created_at,
              b.updated_at, bt.name, s.title, bgd.genres
     LIMIT 1`,
    [bookId]
  );
  return rows[0] ? mapBook(rows[0]) : null;
}

// Public preview metadata endpoint (no authentication or borrowing required)
// Public read-only catalog for landing showcase
bookRouter.get('/public', async (_req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `${BOOK_SELECT}
       GROUP BY b.id, b.series_id, b.type_id, b.volume_number, b.title, b.author,
                b.illustrator, b.publisher, b.release_year, b.synopsis, b.cover_url,
                b.isbn, b.age_rating, b.stock, b.available_stock, b.created_at,
                b.updated_at, bt.name, s.title, bgd.genres
       ORDER BY b.created_at DESC
       LIMIT 36`
    );
    res.json({ data: rows.map(mapBook) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load public catalog.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.get('/:id/preview', async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      res.status(400).json({ error: 'Invalid book ID.' });
      return;
    }

    const book = await fetchSingleBook(bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    res.json({ data: book });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load book preview.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.use(requireAuth);

// Metadata for filters and book forms
bookRouter.get('/meta', async (_req, res) => {
  try {
    const pool = getPool();
    const [typesRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, name, description FROM book_types ORDER BY id ASC`
    );
    const [genresRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, name FROM genres ORDER BY name ASC`
    );
    const [seriesRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, title, original_title, description, country FROM book_series ORDER BY title ASC`
    );

    res.json({
      types: typesRows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        description: r.description ? String(r.description) : null,
      })),
      genres: genresRows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
      })),
      series: seriesRows.map((r) => ({
        id: Number(r.id),
        title: String(r.title),
        original_title: r.original_title ? String(r.original_title) : null,
        description: r.description ? String(r.description) : null,
        country: r.country ? String(r.country) : null,
      })),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load catalog metadata.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.post('/series', requireAdmin, async (req, res) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    const originalTitle = String(req.body?.originalTitle ?? '').trim() || null;
    const country = String(req.body?.country ?? '').trim() || null;
    const description = String(req.body?.description ?? '').trim() || null;

    if (!title) {
      res.status(400).json({ error: 'Series title is required.' });
      return;
    }

    const [result] = await getPool().query<mysql.ResultSetHeader>(
      `INSERT INTO book_series (title, original_title, country, description)
       VALUES (?, ?, ?, ?)`,
      [title, originalTitle, country, description]
    );

    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `SELECT id, title, original_title, description, country
       FROM book_series WHERE id = ?`,
      [result.insertId]
    );

    const row = rows[0]!;
    res.status(201).json({
      data: {
        id: Number(row.id),
        title: String(row.title),
        original_title: row.original_title ? String(row.original_title) : null,
        description: row.description ? String(row.description) : null,
        country: row.country ? String(row.country) : null,
      },
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to create book series.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.get('/available', async (_req, res) => {
  try {
    const [rows] = await getPool().query<mysql.RowDataPacket[]>(
      `${BOOK_SELECT}
       WHERE b.available_stock > 0
       GROUP BY b.id, b.series_id, b.type_id, b.volume_number, b.title, b.author,
                b.illustrator, b.publisher, b.release_year, b.synopsis, b.cover_url,
                b.isbn, b.age_rating, b.stock, b.available_stock, b.created_at,
                b.updated_at, bt.name, s.title, bgd.genres
       ORDER BY b.title ASC`
    );
    res.json({ data: rows.map(mapBook) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load available books.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.get('/', async (req, res) => {
  try {
    const search = String(req.query.search ?? '').trim();
    const typeId = req.query.typeId ? Number(req.query.typeId) : null;
    const genreId = req.query.genreId ? Number(req.query.genreId) : null;
    const availability = String(req.query.availability ?? 'all').trim();
    const sortBy = String(req.query.sortBy ?? 'title_asc').trim();
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize ?? 12)));
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search.length > 0) {
      const like = `%${search}%`;
      conditions.push(
        '(b.title LIKE ? OR b.author LIKE ? OR b.illustrator LIKE ? OR b.isbn LIKE ? OR s.title LIKE ? OR bt.name LIKE ?)'
      );
      params.push(like, like, like, like, like, like);
    }

    if (typeId && Number.isInteger(typeId) && typeId > 0) {
      conditions.push('b.type_id = ?');
      params.push(typeId);
    }

    if (genreId && Number.isInteger(genreId) && genreId > 0) {
      conditions.push(
        'EXISTS (SELECT 1 FROM book_genres bgf WHERE bgf.book_id = b.id AND bgf.genre_id = ?)'
      );
      params.push(genreId);
    }

    if (availability === 'available') {
      conditions.push('b.available_stock > 0');
    } else if (availability === 'out_of_stock') {
      conditions.push('b.available_stock = 0');
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderSql = 'ORDER BY b.title ASC, b.volume_number ASC';
    switch (sortBy) {
      case 'title_desc':
        orderSql = 'ORDER BY b.title DESC';
        break;
      case 'newest':
        orderSql = 'ORDER BY b.created_at DESC';
        break;
      case 'year_desc':
        orderSql = 'ORDER BY b.release_year DESC, b.title ASC';
        break;
      case 'available_desc':
        orderSql = 'ORDER BY b.available_stock DESC, b.title ASC';
        break;
      default:
        orderSql = 'ORDER BY b.title ASC, b.volume_number ASC';
        break;
    }

    const pool = getPool();
    const [countRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM books b
       JOIN book_types bt ON bt.id = b.type_id
       LEFT JOIN book_series s ON s.id = b.series_id
       ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `${BOOK_SELECT}
       ${whereSql}
       GROUP BY b.id, b.series_id, b.type_id, b.volume_number, b.title, b.author,
                b.illustrator, b.publisher, b.release_year, b.synopsis, b.cover_url,
                b.isbn, b.age_rating, b.stock, b.available_stock, b.created_at,
                b.updated_at, bt.name, s.title, bgd.genres
       ${orderSql}
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({
      data: rows.map(mapBook),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to fetch books from catalog.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.get('/:id', async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      res.status(400).json({ error: 'Invalid book ID.' });
      return;
    }
    const book = await fetchSingleBook(bookId);
    if (!book) {
      res.status(404).json({ error: 'The requested book record could not be found.' });
      return;
    }
    res.json({ data: book });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to fetch book details.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.post(
  '/cover',
  requireAdmin,
  (req, res, next) => {
    upload.single('cover')(req, res, (err) => {
      if (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to upload book cover.';
        res.status(400).json({ error: msg });
        return;
      }
      next();
    });
  },
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No cover image file was uploaded.' });
      return;
    }
    res.status(201).json({
      coverUrl: `/uploads/covers/${req.file.filename}`,
    });
  }
);

bookRouter.post('/', requireAdmin, async (req, res) => {
  try {
    const seriesId = req.body?.seriesId ? Number(req.body.seriesId) : null;
    const typeId = Number(req.body?.typeId);
    const volumeNumber = Number(req.body?.volumeNumber ?? 1);
    const title = String(req.body?.title ?? '').trim();
    const author = String(req.body?.author ?? '').trim();
    const illustrator = String(req.body?.illustrator ?? '').trim() || null;
    const publisher = String(req.body?.publisher ?? '').trim() || null;
    const releaseYear = req.body?.releaseYear ? Number(req.body.releaseYear) : null;
    const synopsis = String(req.body?.synopsis ?? '').trim() || null;
    const coverUrl = String(req.body?.coverUrl ?? '').trim() || null;
    const isbn = String(req.body?.isbn ?? '').trim() || null;
    const ageRating = String(req.body?.ageRating ?? '').trim() || null;
    const stock = Number(req.body?.stock);
    const genreIds = Array.isArray(req.body?.genreIds)
      ? (req.body.genreIds as unknown[])
          .map((g) => Number(g))
          .filter((g) => Number.isInteger(g) && g > 0)
      : [];

    if (!title || !author || !Number.isInteger(typeId) || typeId <= 0) {
      res
        .status(400)
        .json({ error: 'Title, author, and book type are required.' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ error: 'Stock quantity must be a non-negative integer.' });
      return;
    }

    const insertedId = await withTransaction(async (conn) => {
      const [result] = await conn.query<mysql.ResultSetHeader>(
        `INSERT INTO books (
          series_id, type_id, volume_number, title, author, illustrator,
          publisher, release_year, synopsis, cover_url, isbn, age_rating,
          stock, available_stock
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          seriesId,
          typeId,
          volumeNumber,
          title,
          author,
          illustrator,
          publisher,
          releaseYear,
          synopsis,
          coverUrl,
          isbn,
          ageRating,
          stock,
          stock,
        ]
      );

      const newBookId = Number(result.insertId);
      if (genreIds.length > 0) {
        const values = genreIds.map((gid) => [newBookId, gid]);
        await conn.query(
          `INSERT INTO book_genres (book_id, genre_id) VALUES ?`,
          [values]
        );
      }

      return newBookId;
    });

    const created = await fetchSingleBook(insertedId);
    res.status(201).json({ data: created });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to add book to catalog.');
    if (mapped.status === 409) {
      res.status(409).json({
        error: 'A book with this ISBN already exists in the catalog.',
      });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.put('/:id', requireAdmin, async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      res.status(400).json({ error: 'Invalid book ID.' });
      return;
    }

    const seriesId = req.body?.seriesId ? Number(req.body.seriesId) : null;
    const typeId = Number(req.body?.typeId);
    const volumeNumber = Number(req.body?.volumeNumber ?? 1);
    const title = String(req.body?.title ?? '').trim();
    const author = String(req.body?.author ?? '').trim();
    const illustrator = String(req.body?.illustrator ?? '').trim() || null;
    const publisher = String(req.body?.publisher ?? '').trim() || null;
    const releaseYear = req.body?.releaseYear ? Number(req.body.releaseYear) : null;
    const synopsis = String(req.body?.synopsis ?? '').trim() || null;
    const coverUrl = String(req.body?.coverUrl ?? '').trim() || null;
    const isbn = String(req.body?.isbn ?? '').trim() || null;
    const ageRating = String(req.body?.ageRating ?? '').trim() || null;
    const stock = Number(req.body?.stock);
    const genreIds = Array.isArray(req.body?.genreIds)
      ? (req.body.genreIds as unknown[])
          .map((g) => Number(g))
          .filter((g) => Number.isInteger(g) && g > 0)
      : [];

    if (!Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ error: 'Stock quantity must be a non-negative integer.' });
      return;
    }

    await withTransaction(async (conn) => {
      const [bookRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT id FROM books WHERE id = ? FOR UPDATE`,
        [bookId]
      );
      if (!bookRows[0]) {
        const err = new Error('Book not found.');
        (err as { statusCode?: number }).statusCode = 404;
        throw err;
      }

      const [loanRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS active_loans
         FROM transactions
         WHERE book_id = ? AND status = 'borrowed'`,
        [bookId]
      );
      const activeLoans = Number(loanRows[0]?.active_loans ?? 0);

      if (stock < activeLoans) {
        const err = new Error(
          `Total stock (${stock}) cannot be less than currently borrowed copies (${activeLoans}).`
        );
        (err as { statusCode?: number }).statusCode = 400;
        throw err;
      }

      const availableStock = stock - activeLoans;
      await conn.query(
        `UPDATE books
         SET series_id = ?, type_id = ?, volume_number = ?, title = ?, author = ?,
             illustrator = ?, publisher = ?, release_year = ?, synopsis = ?,
             cover_url = ?, isbn = ?, age_rating = ?, stock = ?, available_stock = ?
         WHERE id = ?`,
        [
          seriesId,
          typeId,
          volumeNumber,
          title,
          author,
          illustrator,
          publisher,
          releaseYear,
          synopsis,
          coverUrl,
          isbn,
          ageRating,
          stock,
          availableStock,
          bookId,
        ]
      );

      await conn.query(`DELETE FROM book_genres WHERE book_id = ?`, [bookId]);
      if (genreIds.length > 0) {
        const values = genreIds.map((gid) => [bookId, gid]);
        await conn.query(
          `INSERT INTO book_genres (book_id, genre_id) VALUES ?`,
          [values]
        );
      }
    });

    const updated = await fetchSingleBook(bookId);
    res.json({ data: updated });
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
    const mapped = getMysqlHttpError(error, 'Failed to update book record.');
    if (mapped.status === 409) {
      res.status(409).json({
        error: 'Another book in the catalog already uses this ISBN.',
      });
      return;
    }
    res.status(mapped.status).json({ error: mapped.message });
  }
});

bookRouter.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const bookId = Number(req.params.id);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      res.status(400).json({ error: 'Invalid book ID.' });
      return;
    }

    await withTransaction(async (conn) => {
      const [txRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS tx_count
         FROM transactions
         WHERE book_id = ?
         FOR UPDATE`,
        [bookId]
      );

      if (Number(txRows[0]?.tx_count ?? 0) > 0) {
        const err = new Error(
          'Cannot delete a book that has borrowing transaction history. Set stock to 0 instead if retired.'
        );
        (err as { statusCode?: number }).statusCode = 409;
        throw err;
      }

      const [result] = await conn.query<mysql.ResultSetHeader>(
        `DELETE FROM books WHERE id = ?`,
        [bookId]
      );

      if (result.affectedRows === 0) {
        const err = new Error('Book not found.');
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
    const mapped = getMysqlHttpError(error, 'Failed to delete book from catalog.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

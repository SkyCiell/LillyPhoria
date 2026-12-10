import { Router } from 'express';
import type mysql from 'mysql2/promise';
import { getPool, withTransaction } from '../config/db.js';
import { getMysqlHttpError, toIsoString } from '../lib/errors.js';
import {
  requireAdmin,
  requireAuth,
  resolveAuthUser,
  type AuthenticatedRequest,
} from '../middleware/auth.js';

export const chapterRouter = Router();

function mapChapterRow(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    novel_id: Number(row.novel_id),
    chapter_number: Number(row.chapter_number),
    title: String(row.title),
    content: String(row.content),
    publication_status:
      row.publication_status === 'draft' ? 'draft' : 'published',
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

function mapProgressRow(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    novel_id: Number(row.novel_id),
    chapter_id: row.chapter_id ? Number(row.chapter_id) : null,
    chapter_number: row.chapter_number ? Number(row.chapter_number) : null,
    chapter_title: row.chapter_title ? String(row.chapter_title) : null,
    last_read_position: Number(row.last_read_position ?? 0),
    updated_at: toIsoString(row.updated_at),
  };
}

// GET /api/chapters/novel/:novelId — List chapters for a novel ordered by chapter_number
chapterRouter.get('/novel/:novelId', async (req, res) => {
  try {
    const novelId = Number(req.params.novelId);
    if (!Number.isInteger(novelId) || novelId <= 0) {
      res.status(400).json({ error: 'Invalid novel ID.' });
      return;
    }

    const user = await resolveAuthUser(req);
    const includeDrafts =
      req.query.includeDrafts === 'true' && user?.role === 'admin';

    const pool = getPool();
    const statusFilter = includeDrafts
      ? ''
      : "AND publication_status = 'published'";

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, novel_id, chapter_number, title, content, publication_status, created_at, updated_at
       FROM chapters
       WHERE novel_id = ? ${statusFilter}
       ORDER BY chapter_number ASC`,
      [novelId]
    );

    res.json({
      data: rows.map(mapChapterRow),
      total: rows.length,
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load novel chapters.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// GET /api/chapters/progress/:novelId — Get authenticated user's reading progress for a novel
chapterRouter.get(
  '/progress/:novelId',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const novelId = Number(req.params.novelId);
      if (!Number.isInteger(novelId) || novelId <= 0) {
        res.status(400).json({ error: 'Invalid novel ID.' });
        return;
      }

      const [rows] = await getPool().query<mysql.RowDataPacket[]>(
        `SELECT rp.id, rp.user_id, rp.novel_id, rp.chapter_id, rp.last_read_position, rp.updated_at,
                c.chapter_number, c.title AS chapter_title
         FROM reading_progress rp
         LEFT JOIN chapters c ON c.id = rp.chapter_id
         WHERE rp.user_id = ? AND rp.novel_id = ?
         LIMIT 1`,
        [req.authUser!.id, novelId]
      );

      res.json({ data: rows[0] ? mapProgressRow(rows[0]) : null });
    } catch (error) {
      const mapped = getMysqlHttpError(error, 'Failed to load reading progress.');
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// PUT /api/chapters/progress/:novelId — Save/update authenticated user's reading progress
chapterRouter.put(
  '/progress/:novelId',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const novelId = Number(req.params.novelId);
      const chapterId = Number(req.body?.chapter_id);
      const lastReadPosition = Math.max(
        0,
        Math.min(100, Math.round(Number(req.body?.last_read_position ?? 0)))
      );

      if (!Number.isInteger(novelId) || novelId <= 0) {
        res.status(400).json({ error: 'Invalid novel ID.' });
        return;
      }
      if (!Number.isInteger(chapterId) || chapterId <= 0) {
        res.status(400).json({ error: 'Invalid chapter ID.' });
        return;
      }

      const pool = getPool();
      const [chapterRows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT id, novel_id FROM chapters WHERE id = ? AND novel_id = ? LIMIT 1`,
        [chapterId, novelId]
      );
      if (!chapterRows[0]) {
        res.status(404).json({ error: 'Chapter does not belong to this novel.' });
        return;
      }

      await pool.query(
        `INSERT INTO reading_progress (user_id, novel_id, chapter_id, last_read_position)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           chapter_id = VALUES(chapter_id),
           last_read_position = VALUES(last_read_position),
           updated_at = CURRENT_TIMESTAMP`,
        [req.authUser!.id, novelId, chapterId, lastReadPosition]
      );

      const [rows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT rp.id, rp.user_id, rp.novel_id, rp.chapter_id, rp.last_read_position, rp.updated_at,
                c.chapter_number, c.title AS chapter_title
         FROM reading_progress rp
         LEFT JOIN chapters c ON c.id = rp.chapter_id
         WHERE rp.user_id = ? AND rp.novel_id = ?
         LIMIT 1`,
        [req.authUser!.id, novelId]
      );

      res.json({ data: rows[0] ? mapProgressRow(rows[0]) : null });
    } catch (error) {
      const mapped = getMysqlHttpError(error, 'Failed to save reading progress.');
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// GET /api/chapters/novel/:novelId/:chapterNumber — Get single chapter with prev/next navigation
chapterRouter.get('/novel/:novelId/:chapterNumber', async (req, res) => {
  try {
    const novelId = Number(req.params.novelId);
    const chapterNumber = Number(req.params.chapterNumber);
    if (
      !Number.isInteger(novelId) ||
      novelId <= 0 ||
      !Number.isInteger(chapterNumber) ||
      chapterNumber <= 0
    ) {
      res.status(400).json({ error: 'Invalid novel or chapter number.' });
      return;
    }

    const user = await resolveAuthUser(req);
    const isAdmin = user?.role === 'admin';
    const statusFilter = isAdmin ? '' : "AND publication_status = 'published'";

    const pool = getPool();
    const [allRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, novel_id, chapter_number, title, content, publication_status, created_at, updated_at
       FROM chapters
       WHERE novel_id = ? ${statusFilter}
       ORDER BY chapter_number ASC`,
      [novelId]
    );

    const idx = allRows.findIndex(
      (row) => Number(row.chapter_number) === chapterNumber
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const currentRow = allRows[idx];
    if (!currentRow) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const prevRow = idx > 0 ? allRows[idx - 1] : null;
    const nextRow = idx < allRows.length - 1 ? allRows[idx + 1] : null;

    res.json({
      data: mapChapterRow(currentRow),
      navigation: {
        position: idx + 1,
        total: allRows.length,
        prev_chapter_number: prevRow ? Number(prevRow.chapter_number) : null,
        next_chapter_number: nextRow ? Number(nextRow.chapter_number) : null,
      },
    });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to load chapter.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// POST /api/chapters/novel/:novelId — Admin: create a new chapter
chapterRouter.post(
  '/novel/:novelId',
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const novelId = Number(req.params.novelId);
      const chapterNumber = Number(req.body?.chapter_number);
      const title = String(req.body?.title ?? '').trim();
      const content = String(req.body?.content ?? '').trim();
      const publicationStatus =
        req.body?.publication_status === 'draft' ? 'draft' : 'published';

      if (!Number.isInteger(novelId) || novelId <= 0) {
        res.status(400).json({ error: 'Invalid novel ID.' });
        return;
      }
      if (!Number.isInteger(chapterNumber) || chapterNumber <= 0) {
        res.status(400).json({ error: 'Chapter number must be a positive integer.' });
        return;
      }
      if (!title) {
        res.status(400).json({ error: 'Chapter title is required.' });
        return;
      }
      if (!content) {
        res.status(400).json({ error: 'Chapter content is required.' });
        return;
      }

      const pool = getPool();
      const [novelRows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT id FROM books WHERE id = ? LIMIT 1`,
        [novelId]
      );
      if (!novelRows[0]) {
        res.status(404).json({ error: 'Parent novel not found.' });
        return;
      }

      const [dupRows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT id FROM chapters WHERE novel_id = ? AND chapter_number = ? LIMIT 1`,
        [novelId, chapterNumber]
      );
      if (dupRows[0]) {
        res.status(409).json({
          error: `Chapter ${chapterNumber} already exists for this novel.`,
        });
        return;
      }

      const [result] = await pool.query<mysql.ResultSetHeader>(
        `INSERT INTO chapters (novel_id, chapter_number, title, content, publication_status)
         VALUES (?, ?, ?, ?, ?)`,
        [novelId, chapterNumber, title, content, publicationStatus]
      );

      const [createdRows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT id, novel_id, chapter_number, title, content, publication_status, created_at, updated_at
         FROM chapters WHERE id = ? LIMIT 1`,
        [result.insertId]
      );
      const createdRow = createdRows[0];
      if (!createdRow) {
        res.status(500).json({ error: 'Failed to load created chapter.' });
        return;
      }

      res.status(201).json({ data: mapChapterRow(createdRow) });
    } catch (error) {
      const mapped = getMysqlHttpError(error, 'Failed to create chapter.');
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// POST /api/chapters/novel/:novelId/reorder — Admin: reorder chapters safely
chapterRouter.post(
  '/novel/:novelId/reorder',
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const novelId = Number(req.params.novelId);
      const chapterIdsRaw = req.body?.chapterIds;

      if (!Number.isInteger(novelId) || novelId <= 0) {
        res.status(400).json({ error: 'Invalid novel ID.' });
        return;
      }
      if (!Array.isArray(chapterIdsRaw) || chapterIdsRaw.length === 0) {
        res.status(400).json({ error: 'chapterIds array is required.' });
        return;
      }

      const chapterIds = chapterIdsRaw.map((id) => Number(id));
      if (chapterIds.some((id) => !Number.isInteger(id) || id <= 0)) {
        res.status(400).json({ error: 'Invalid chapter ID in reorder list.' });
        return;
      }

      const updated = await withTransaction(async (conn) => {
        const [existing] = await conn.query<mysql.RowDataPacket[]>(
          `SELECT id FROM chapters WHERE novel_id = ?`,
          [novelId]
        );
        const existingSet = new Set(existing.map((r) => Number(r.id)));
        if (
          existingSet.size !== chapterIds.length ||
          chapterIds.some((id) => !existingSet.has(id))
        ) {
          throw new Error(
            'Reorder list must include every chapter belonging to this novel.'
          );
        }

        // Shift to temporary numbers to avoid uq_novel_chapter collisions
        for (let i = 0; i < chapterIds.length; i += 1) {
          await conn.query(
            `UPDATE chapters SET chapter_number = ? WHERE id = ? AND novel_id = ?`,
            [100000 + i + 1, chapterIds[i], novelId]
          );
        }

        for (let i = 0; i < chapterIds.length; i += 1) {
          await conn.query(
            `UPDATE chapters SET chapter_number = ? WHERE id = ? AND novel_id = ?`,
            [i + 1, chapterIds[i], novelId]
          );
        }

        const [rows] = await conn.query<mysql.RowDataPacket[]>(
          `SELECT id, novel_id, chapter_number, title, content, publication_status, created_at, updated_at
           FROM chapters
           WHERE novel_id = ?
           ORDER BY chapter_number ASC`,
          [novelId]
        );
        return rows.map(mapChapterRow);
      });

      res.json({ data: updated });
    } catch (error) {
      if (error instanceof Error && error.message.includes('Reorder list')) {
        res.status(400).json({ error: error.message });
        return;
      }
      const mapped = getMysqlHttpError(error, 'Failed to reorder chapters.');
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// PUT /api/chapters/:id — Admin: update a chapter
chapterRouter.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const chapterId = Number(req.params.id);
    if (!Number.isInteger(chapterId) || chapterId <= 0) {
      res.status(400).json({ error: 'Invalid chapter ID.' });
      return;
    }

    const pool = getPool();
    const [existingRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, novel_id, chapter_number, title, content, publication_status
       FROM chapters WHERE id = ? LIMIT 1`,
      [chapterId]
    );
    const existing = existingRows[0];
    if (!existing) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const chapterNumber =
      req.body?.chapter_number !== undefined
        ? Number(req.body.chapter_number)
        : Number(existing.chapter_number);
    const title =
      req.body?.title !== undefined
        ? String(req.body.title).trim()
        : String(existing.title);
    const content =
      req.body?.content !== undefined
        ? String(req.body.content).trim()
        : String(existing.content);
    const publicationStatus =
      req.body?.publication_status === 'draft'
        ? 'draft'
        : req.body?.publication_status === 'published'
          ? 'published'
          : existing.publication_status;

    if (!Number.isInteger(chapterNumber) || chapterNumber <= 0) {
      res.status(400).json({ error: 'Chapter number must be a positive integer.' });
      return;
    }
    if (!title) {
      res.status(400).json({ error: 'Chapter title is required.' });
      return;
    }
    if (!content) {
      res.status(400).json({ error: 'Chapter content is required.' });
      return;
    }

    const [dupRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id FROM chapters WHERE novel_id = ? AND chapter_number = ? AND id <> ? LIMIT 1`,
      [existing.novel_id, chapterNumber, chapterId]
    );
    if (dupRows[0]) {
      res.status(409).json({
        error: `Chapter ${chapterNumber} already exists for this novel.`,
      });
      return;
    }

    await pool.query(
      `UPDATE chapters
       SET chapter_number = ?, title = ?, content = ?, publication_status = ?
       WHERE id = ?`,
      [chapterNumber, title, content, publicationStatus, chapterId]
    );

    const [updatedRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT id, novel_id, chapter_number, title, content, publication_status, created_at, updated_at
       FROM chapters WHERE id = ? LIMIT 1`,
      [chapterId]
    );
    const updatedRow = updatedRows[0];
    if (!updatedRow) {
      res.status(404).json({ error: 'Chapter not found after update.' });
      return;
    }

    res.json({ data: mapChapterRow(updatedRow) });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to update chapter.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// DELETE /api/chapters/:id — Admin: delete a single chapter without deleting parent novel
chapterRouter.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const chapterId = Number(req.params.id);
    if (!Number.isInteger(chapterId) || chapterId <= 0) {
      res.status(400).json({ error: 'Invalid chapter ID.' });
      return;
    }

    const [result] = await getPool().query<mysql.ResultSetHeader>(
      `DELETE FROM chapters WHERE id = ?`,
      [chapterId]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    res.json({ success: true, deletedId: chapterId });
  } catch (error) {
    const mapped = getMysqlHttpError(error, 'Failed to delete chapter.');
    res.status(mapped.status).json({ error: mapped.message });
  }
});

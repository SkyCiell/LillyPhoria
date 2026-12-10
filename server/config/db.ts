import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { env, isDbConfigured } from './env.js';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!isDbConfigured()) {
    throw new Error(
      'MySQL environment variables are incomplete. Check MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE in .env.'
    );
  }
  if (!pool) {
    pool = mysql.createPool({
      host: env.mysqlHost,
      port: env.mysqlPort,
      user: env.mysqlUser,
      password: env.mysqlPassword,
      database: env.mysqlDatabase,
      ...(process.env.MYSQL_SSL === 'true'
        ? { ssl: { rejectUnauthorized: true } }
        : {}),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    });
  }
  return pool;
}

export async function withTransaction<T>(
  callback: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

const REQUIRED_TABLES = [
  'book_types',
  'genres',
  'users',
  'book_series',
  'books',
  'book_genres',
  'transactions',
];

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  schemaReady: boolean;
  message: string;
}> {
  if (!isDbConfigured()) {
    return {
      configured: false,
      connected: false,
      schemaReady: false,
      message:
        'MYSQL_HOST, MYSQL_USER, or MYSQL_DATABASE is missing in .env.',
    };
  }

  try {
    const db = getPool();
    await db.query('SELECT 1');

    const [rows] = await db.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS table_count
       FROM information_schema.tables
       WHERE table_schema = ?
         AND table_name IN (?)`,
      [env.mysqlDatabase, REQUIRED_TABLES]
    );

    const count = Number(rows[0]?.table_count ?? 0);
    if (count < REQUIRED_TABLES.length) {
      return {
        configured: true,
        connected: true,
        schemaReady: false,
        message: `Connected to MySQL (${env.mysqlDatabase}), but ${REQUIRED_TABLES.length - count} required tables are missing. Run \`npm run db:setup\` or import database/schema.sql.`,
      };
    }

    return {
      configured: true,
      connected: true,
      schemaReady: true,
      message: 'MySQL connection and digital_library schema are ready.',
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to connect to MySQL.';
    return {
      configured: true,
      connected: false,
      schemaReady: false,
      message,
    };
  }
}

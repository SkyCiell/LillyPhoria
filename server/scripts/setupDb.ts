import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import { splitSqlStatements } from '../lib/sqlSplitter.js';

async function runSqlFile(
  conn: mysql.Connection,
  relativePath: string
): Promise<void> {
  const fullPath = path.resolve(process.cwd(), relativePath);
  const sql = await fs.readFile(fullPath, 'utf8');
  const statements = splitSqlStatements(sql);

  for (const statement of statements) {
    await conn.query(statement);
  }
}

async function main() {
  if (!env.mysqlHost || !env.mysqlUser || !env.mysqlDatabase) {
    throw new Error(
      'Missing MYSQL_HOST, MYSQL_USER, or MYSQL_DATABASE in .env.'
    );
  }

  const conn = await mysql.createConnection({
    host: env.mysqlHost,
    port: env.mysqlPort,
    user: env.mysqlUser,
    password: env.mysqlPassword,
    timezone: 'Z',
  });

  try {
    console.log(`Connecting to MySQL at ${env.mysqlHost}:${env.mysqlPort}...`);
    await runSqlFile(conn, 'database/schema.sql');
    console.log('Applied database/schema.sql successfully.');
    await runSqlFile(conn, 'database/seed.sql');
    console.log('Applied database/seed.sql successfully.');
    console.log('Database setup complete.');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Database setup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

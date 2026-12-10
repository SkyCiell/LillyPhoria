import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 4000),
  mysqlHost: (process.env.MYSQL_HOST ?? '127.0.0.1').trim(),
  mysqlPort: Number(process.env.MYSQL_PORT ?? 3306),
  mysqlUser: (process.env.MYSQL_USER ?? '').trim(),
  mysqlPassword: process.env.MYSQL_PASSWORD ?? '',
  mysqlDatabase: (process.env.MYSQL_DATABASE ?? 'perpus_ukk').trim(),
  jwtSecret:
    process.env.JWT_SECRET?.trim() ||
    'lillyphoria-dev-fallback-secret-change-me',
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').trim(),
};

export function isDbConfigured(): boolean {
  return Boolean(env.mysqlHost && env.mysqlUser && env.mysqlDatabase);
}

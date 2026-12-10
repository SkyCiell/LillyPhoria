// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from '../../server/lib/security';
import { splitSqlStatements } from '../../server/lib/sqlSplitter';
import { getMysqlHttpError } from '../../server/lib/errors';

describe('Backend security, SQL splitter, and error mapping', () => {
  it('hashes and verifies passwords with scrypt timing-safe check', () => {
    const hashed = hashPassword('MySecretPass1');
    expect(verifyPassword('MySecretPass1', hashed)).toBe(true);
    expect(verifyPassword('WrongPass1', hashed)).toBe(false);
  });

  it('verifies seeded hashes in database/seed.sql match demo passwords', () => {
    const seedSql = fs.readFileSync(
      path.resolve(process.cwd(), 'database/seed.sql'),
      'utf8'
    );
    const matches = Array.from(
      seedSql.matchAll(/'([a-f0-9]{32}:[a-f0-9]{128})'/g)
    ).map((m) => m[1]!);

    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(verifyPassword('Admin123!', matches[0]!)).toBe(true);
    expect(verifyPassword('Student123!', matches[1]!)).toBe(true);
  });

  it('signs and verifies JWT tokens and rejects tampering or expiry', () => {
    const token = signAuthToken('1', 'admin', 3600);
    const decoded = verifyAuthToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.sub).toBe('1');
    expect(decoded?.role).toBe('admin');

    expect(verifyAuthToken(`${token}tamper`)).toBeNull();

    const expired = signAuthToken('1', 'student', -10);
    expect(verifyAuthToken(expired)).toBeNull();
  });

  it('splits database/schema.sql including DELIMITER // stored procedures cleanly', () => {
    const schemaSql = fs.readFileSync(
      path.resolve(process.cwd(), 'database/schema.sql'),
      'utf8'
    );
    const statements = splitSqlStatements(schemaSql);

    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `book_types`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `genres`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `users`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `book_series`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `books`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `book_genres`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE TABLE IF NOT EXISTS `transactions`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE PROCEDURE `sp_request_borrow`'))).toBe(true);
    expect(statements.some((s) => s.includes('CREATE PROCEDURE `sp_return_book`'))).toBe(true);
    expect(statements.every((s) => !s.includes('DELIMITER'))).toBe(true);
  });

  it('maps MySQL error codes to appropriate HTTP statuses', () => {
    expect(
      getMysqlHttpError({ code: 'ER_DUP_ENTRY', errno: 1062 }).status
    ).toBe(409);

    expect(
      getMysqlHttpError({ code: 'ER_ROW_IS_REFERENCED_2', errno: 1451 }).status
    ).toBe(409);

    expect(
      getMysqlHttpError({
        errno: 1644,
        sqlMessage: 'Book not found.',
      })
    ).toEqual({ status: 404, message: 'Book not found.' });

    expect(
      getMysqlHttpError({
        errno: 1644,
        sqlMessage: 'You are not authorized to return this book.',
      })
    ).toEqual({
      status: 403,
      message: 'You are not authorized to return this book.',
    });
  });
});

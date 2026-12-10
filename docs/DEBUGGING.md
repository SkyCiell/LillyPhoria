# Debugging and Troubleshooting Documentation (`digital_library`)

## 1. Schema Alignment & Edge Cases Resolved

### 1.1 Overdue State Computation Without Altering `transactions.status` ENUM
- **Context:** `digital_library.transactions.status` defines `ENUM('pending', 'borrowed', 'returned', 'rejected')`.
- **Resolution:** Overdue status is evaluated dynamically in MySQL queries (`t.status = 'borrowed' AND t.due_date < CURDATE()`) and UI date helpers (`isTransactionOverdue`, `isReturnedLate`) rather than writing an unsupported enum literal.

### 1.2 MySQL `YEAR` Range on `books.release_year`
- **Context:** MySQL `YEAR` accepts `1901` to `2155` (unlike unrestricted integer columns).
- **Resolution:** Zod validation in `src/lib/schemas.ts` validates `releaseYear` between `1901` and `currentYear + 1` (or blank when omitted).

### 1.3 MySQL `DATE` Timezone Shift Prevention
- **Context:** Converting `YYYY-MM-DD` strings via `new Date(iso)` in UTC+7 shifts dates backward or forward depending on midnight parsing.
- **Resolution:** `formatMysqlDateField()` in `server/lib/errors.ts` serializes `DATE` fields as literal `'YYYY-MM-DD'` strings, and `parseDateValue()` in `src/lib/date.ts` constructs local calendar `Date` objects directly from `YYYY-MM-DD`.

### 1.4 Referential Integrity on Books and Users (`errno 1451`)
- **Context:** `transactions` references `users(id)` and `books(id)` without `ON DELETE CASCADE`.
- **Resolution:** `DELETE /api/books/:id` and `DELETE /api/members/:id` catch referenced history cleanly (`409`) and guide administrators to set `stock = 0` or toggle `is_active = false` instead of erasing historical audit logs.

## 2. Common Troubleshooting

- **Missing tables in `digital_library`:** Run `npm run db:setup` (idempotent `CREATE TABLE IF NOT EXISTS` + `INSERT IGNORE` seed data) or execute `database/schema.sql` and `database/seed.sql` in MySQL Workbench.
- **Port 3306 connection error:** Verify MySQL Server 8.0 / Laragon is running and `.env` matches your host, user, password, and `MYSQL_DATABASE=digital_library`.

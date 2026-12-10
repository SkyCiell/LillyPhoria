# Function, Stored Procedure, and API Security Documentation

## 1. MySQL 8.0 Stored Procedures (`database/schema.sql`)

All circulation transitions execute inside InnoDB `START TRANSACTION` blocks with `SELECT ... FOR UPDATE` row locks and `EXIT HANDLER FOR SQLEXCEPTION` rollbacks:

| Stored Procedure | Caller Access | Atomic Behavior & Business Rules |
|---|---|---|
| `sp_request_borrow(p_user_id, p_book_id, p_due_date, OUT p_new_tx_id)` | Student (`POST /api/transactions/request`) | Verifies active user, validates due date (`CURDATE() + 1` to `+30 days`), locks `books` row `FOR UPDATE`, rejects if `available_stock = 0` or duplicate `pending`/`borrowed` loan exists, and inserts a `'pending'` row. |
| `sp_approve_borrow(p_tx_id, p_due_date)` | Admin (`POST /api/transactions/:id/approve`) | Locks transaction and book rows `FOR UPDATE`, verifies `status = 'pending'` and `available_stock > 0`, decrements `available_stock` by 1, and sets `status = 'borrowed'` and `borrowing_date = CURDATE()`. |
| `sp_reject_borrow(p_tx_id)` | Admin (`POST /api/transactions/:id/reject`) | Locks transaction `FOR UPDATE`, requires `status = 'pending'`, and updates `status = 'rejected'`. |
| `sp_admin_create_borrowing(p_user_id, p_book_id, p_due_date, OUT p_new_tx_id)` | Admin (`POST /api/transactions/direct`) | Verifies active member and future due date, locks book `FOR UPDATE`, blocks zero stock or duplicate active loans, decrements `available_stock`, and inserts `'borrowed'`. |
| `sp_return_book(p_tx_id, p_caller_id, p_is_admin)` | Owner or Admin (`POST /api/transactions/:id/return`) | Verifies caller owns the transaction or is admin, locks transaction and book `FOR UPDATE`, requires `status = 'borrowed'`, sets `status = 'returned'` and `return_date = CURDATE()`, and increments `available_stock = LEAST(stock, available_stock + 1)`. |

## 2. Backend Security & Middleware (`server/`)

- **`server/lib/security.ts`:** `hashPassword` / `verifyPassword` (`crypto.scryptSync` + `crypto.timingSafeEqual`) and `signAuthToken` / `verifyAuthToken` (HMAC-SHA256 JWTs in `httpOnly`, `SameSite=Lax` cookie `lillyphoria_token`).
- **`server/middleware/auth.ts`:** `requireAuth` validates JWT and verifies live user existence and `is_active = TRUE` in `users`; `requireAdmin` enforces `role === 'admin'`.
- **Transactional Book & Member Integrity:** `PUT /api/books/:id` validates `stock >= activeBorrowedCount` inside `withTransaction` before recalculating `available_stock` and syncing `book_genres`. Deletions on referenced books or users are blocked cleanly (`409 Conflict`), while `users.is_active` supports safe deactivation.

# System Evaluation Report (`digital_library`)

## 1. Scope & Verification Summary

This evaluation covers the **LillyPhoria** Digital School Library Management System aligned to the `digital_library` MySQL 8.0 schema (`book_types`, `genres`, `users`, `book_series`, `books`, `book_genres`, `transactions`, and reporting views).

- **Verified Checks:** Strict TypeScript compilation (both client and Express server), Vite production bundle, automated Vitest test suite (unit, schema, security, SQL parser, component, and page interaction tests), WCAG AA contrast checks, and live MySQL 8.0 `digital_library` execution (`npm run db:setup` and live REST API flow verification).

## 2. Security & Integrity Findings

1. **Authentication & RBAC:** Scrypt password hashing, HMAC-SHA256 JWT tokens in `httpOnly` cookies, live `is_active` and `role` verification on every protected route (`requireAuth`, `requireAdmin`), and server-forced `role = 'student'` on public registration.
2. **Atomic Circulation Control:** Stored procedures (`sp_request_borrow`, `sp_approve_borrow`, `sp_reject_borrow`, `sp_admin_create_borrowing`, `sp_return_book`) execute inside InnoDB transactions with `SELECT ... FOR UPDATE` row locks, preventing negative stock or duplicate active requests.
3. **Visual & Accessibility Quality:** Adheres to the Lily palette (`#9065BB`, `#C69BE8`, `#F0CDEB`, `#EBDCF7`, `#F6EAFB`, `#62427F`, `#30243F`, `#49345F`), verified contrast pairings, responsive desktop/mobile navigation, and complete Loading/Empty/Error states.

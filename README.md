# LillyPhoria — Digital School Library Management System

> *"We are guardians, but also a bunch of miserable wretches that are constantly fighting against threats and madness."*
> — **Cuttlefish That Loves Diving**, *Lord of the Mysteries*

> *"The Fool that doesn't belong to this era; The Mysterious Ruler above the gray fog; The King of Yellow and Black who wields good luck."*
> — **Lord of the Mysteries**

**LillyPhoria** is a full-stack, editorial Digital School Library Management System crafted around the tactile experience of physical books—3D bookshelves, page-turning animations, multi-chapter novels, and quiet reading rooms—powered by **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Node.js/Express, and MySQL 8.0**.

---

## Core Experience

- **Tactile Book Interface**: Animated 3D book-opening splash screen, interactive 3D bookshelves, hover-opening volumes, and miniature-book `BookDropdown` controls across the entire app.
- **Multi-Chapter Novel System**: Novels act as parent volumes (`books`) containing ordered `chapters` with a two-page physical **Table of Contents**, a dedicated **Chapter Reader** with Previous/Next chapter navigation, font-size/theme controls, and per-user `reading_progress` tracking.
- **Book Preview Reader**: Public reading room (`/books/:id/preview`) with independent editorial introductions, typography controls, and light/dark reading themes—no login required.

---

## Features

### Student Portal
- **Authentication**: Self-registration (with optional `student_number`), login with Zod validation, password visibility toggles, and HTTP-only JWT cookie sessions.
- **Personal Library & Catalog**: Interactive 3D bookshelf home, multi-format catalog (*Light Novel, Web Novel, Manga, Manhwa, Manhua, Donghua Novel*), genre/availability filtering, search, sorting, and pagination.
- **Novel Details & Borrowing**: Series, volume, illustrator, age rating, genres, two-page Table of Contents, and atomic borrow requests (`sp_request_borrow`) preventing duplicate loans and zero-stock checkouts.
- **My Borrowings & History**: Physical loan bookshelf for active loans, due-date tracking, return confirmation, and chronological borrowing archive.

### Administrator (Librarian) Console
- **Admin Dashboard**: Live MySQL circulation metrics, pending verification queue, overdue alerts, 14-day circulation trend chart, and stock distribution by format.
- **Book & Chapter Management**: Full book CRUD, inline series creation, multi-genre tagging, local cover uploads (`/uploads/covers/`), and dedicated chapter management (`/admin/books/:id/chapters`) with add, edit, safe delete, and transactional reordering.
- **Member, Transaction & Return Desks**: Student/member management, direct desk checkouts (`sp_admin_create_borrowing`), borrow approval/rejection, and return processing (`sp_return_book`) with late-return auditing.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, React Hook Form + Zod, Lucide React
- **Backend**: Node.js, Express 5, Multer, JWT (`httpOnly` cookies)
- **Database**: MySQL 8.0 (`digital_library` schema with views, stored procedures, and transactional chapter/stock safety)
- **Testing**: Vitest & React Testing Library

---

## Setup & Local Execution

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure `.env`
Ensure `.env` matches your local MySQL 8.0 instance (`digital_library` on `127.0.0.1:3306`):
```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=digital_library

PORT=4000
JWT_SECRET=replace_with_random_secret
CORS_ORIGIN=http://localhost:5173
VITE_API_PROXY_TARGET=http://127.0.0.1:4000
```

### 3. Initialize Database & Seed Data
```bash
npm run db:setup
```
Or run `database/schema.sql` and `database/seed.sql` directly in MySQL Workbench.

### 4. Start Development Servers
```bash
npm run dev
```
- **Web App**: `http://localhost:5173`
- **Express API**: `http://127.0.0.1:4000` (proxied via `/api` and `/uploads`)

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@lillyphoria.sch.id` | `Admin123!` |
| Student | `nadia@lillyphoria.sch.id` | `Student123!` |
| Student | `rafi@lillyphoria.sch.id` | `Student123!` |
| Student | `clara@lillyphoria.sch.id` | `Student123!` |

---

## Scripts

- `npm run dev` — Run Express API (`:4000`) and Vite dev server (`:5173`)
- `npm run db:setup` — Apply MySQL schema, views, stored procedures, and seed data
- `npm run typecheck` — Run strict TypeScript checks for client and server
- `npm run build` — Build production client bundle (`dist/`)
- `npm run build:server` — Compile Express server (`dist-server/`)
- `npm test` — Run Vitest unit & component tests

---

> *"Every journey has its destination, and every archived page waits for a reader."*
> — **LillyPhoria Archives**

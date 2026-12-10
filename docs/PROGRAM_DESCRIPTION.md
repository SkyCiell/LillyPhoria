# Program Description: LillyPhoria Digital School Library

## 1. Overview

**LillyPhoria** (`digital_library`) is a full-stack Digital School Library Management System built for UKK (Uji Kompetensi Keahlian) Software Engineering requirements. It pairs a **React + TypeScript + Vite + Tailwind CSS** client with an **Express + TypeScript + MySQL 8.0** backend API backed by the `digital_library` schema (`book_types`, `genres`, `users`, `book_series`, `books`, `book_genres`, `transactions`, and reporting views).

## 2. Technology Stack

- **Frontend:** React 19, strict TypeScript, Vite, Tailwind CSS v4, Lucide React, React Router v7, React Hook Form + Zod
- **Offline Typography & Assets:** Bundled `@fontsource/cormorant-garamond`, `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono`, and local SVG jacket art under `public/covers/`
- **Backend API:** Node.js + Express 5 (`server/`) with `scrypt` salted password hashing, HMAC-SHA256 JWT tokens in `httpOnly` cookies, `multer` local cover uploads (`/uploads/covers/`), and `mysql2/promise` connection pooling
- **Database:** MySQL 8.0 (`digital_library` database in `database/schema.sql` and `database/seed.sql`)

## 3. Roles & Workflows

- **Student Portal (`/student/*`):** Register with optional `student_number`, browse Light Novels / Manga / Manhwa / Web Novels / Manhua / Donghua Novels filtered by format and genre, request borrowing windows (`sp_request_borrow`), cancel pending requests, return borrowed volumes (`sp_return_book`), inspect full history, and update profile name or student number.
- **Administrator Console (`/admin/*`):** Inspect live inventory and overdue alerts on the Admin Dashboard, manage books with formats, series, multi-genre tags, cover uploads, and stock validation, manage members (including `student_number`, `role`, `is_active`, and borrowing ledgers), verify or reject pending requests, issue direct desk loans, and process returns.

# Entity Relationship Diagram (ERD) Documentation (`digital_library`)

## 1. Visual Schema Overview

```mermaid
erDiagram
    BOOK_TYPES ||--o{ BOOKS : "classifies (1:N)"
    BOOK_SERIES ||--o{ BOOKS : "groups volumes (1:N)"
    BOOKS ||--o{ BOOK_GENRES : "tagged with (1:N)"
    GENRES ||--o{ BOOK_GENRES : "applied to (1:N)"
    USERS ||--o{ TRANSACTIONS : "requests / borrows (1:N)"
    BOOKS ||--o{ TRANSACTIONS : "circulates in (1:N)"

    BOOK_TYPES {
        int id PK
        varchar_50 name UK
        text description
        timestamp created_at
    }

    GENRES {
        int id PK
        varchar_50 name UK
    }

    USERS {
        bigint id PK
        varchar_150 full_name
        varchar_150 email UK
        varchar_255 password_hash
        varchar_30 student_number UK
        enum role "admin | student"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    BOOK_SERIES {
        bigint id PK
        varchar_200 title
        varchar_200 original_title
        text description
        varchar_80 country
        timestamp created_at
    }

    BOOKS {
        bigint id PK
        bigint series_id FK
        int type_id FK
        decimal_6_2 volume_number
        varchar_200 title
        varchar_150 author
        varchar_150 illustrator
        varchar_150 publisher
        year release_year
        text synopsis
        text cover_url
        varchar_30 isbn UK
        varchar_20 age_rating
        int stock
        int available_stock "CHECK (available_stock <= stock)"
        timestamp created_at
        timestamp updated_at
    }

    BOOK_GENRES {
        bigint book_id PK,FK
        int genre_id PK,FK
    }

    TRANSACTIONS {
        bigint id PK
        bigint user_id FK
        bigint book_id FK
        date borrowing_date
        date due_date
        date return_date
        enum status "pending | borrowed | returned | rejected"
        timestamp created_at
        timestamp updated_at
    }
```

## 2. Tables & Reporting Views (`digital_library`)

- **`book_types`:** Master format lookup (`Light Novel`, `Web Novel`, `Manga`, `Manhwa`, `Manhua`, `Donghua Novel`).
- **`genres` & `book_genres`:** Many-to-many subject tags across 18 seeded genres (`Action`, `Fantasy`, `Isekai`, `Mystery`, etc.).
- **`book_series`:** Optional series metadata grouping multi-volume titles.
- **`books`:** Volume-level bibliographic holdings with `CHECK (available_stock <= stock)` and indexes on `title`, `author`, `type_id`, and `series_id`.
- **`users`:** Member accounts (`admin` / `student`) with unique `email`, optional unique `student_number`, scrypt `password_hash`, and `is_active` flag.
- **`transactions`:** Borrowing requests and loans (`pending`, `borrowed`, `returned`, `rejected`). Overdue loans are evaluated dynamically where `status = 'borrowed' AND due_date < CURDATE()`.
- **Views:** `book_catalog`, `book_genre_details`, and `transaction_details`.

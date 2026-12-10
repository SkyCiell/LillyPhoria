-- ============================================================================
-- LILLYPHORIA DIGITAL LIBRARY DATABASE
-- MySQL 8.0+ Schema, Views, and Atomic Stored Procedures
-- Safe to run on an empty or partially created `digital_library` database.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `digital_library`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `digital_library`;

-- ============================================================================
-- 1. BOOK TYPES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `book_types` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `description` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. GENRES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `genres` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. USERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `student_number` VARCHAR(30) UNIQUE,
  `role` ENUM('admin', 'student') NOT NULL DEFAULT 'student',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. BOOK SERIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `book_series` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(200) NOT NULL,
  `original_title` VARCHAR(200),
  `description` TEXT,
  `country` VARCHAR(80),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. BOOKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS `books` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `series_id` BIGINT UNSIGNED,
  `type_id` INT UNSIGNED NOT NULL,
  `volume_number` DECIMAL(6,2) DEFAULT 1,
  `title` VARCHAR(200) NOT NULL,
  `author` VARCHAR(150) NOT NULL,
  `illustrator` VARCHAR(150),
  `publisher` VARCHAR(150),
  `release_year` YEAR,
  `synopsis` TEXT,
  `cover_url` TEXT,
  `isbn` VARCHAR(30) UNIQUE,
  `age_rating` VARCHAR(20),
  `stock` INT UNSIGNED NOT NULL DEFAULT 0,
  `available_stock` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`series_id`) REFERENCES `book_series`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`type_id`) REFERENCES `book_types`(`id`),
  CONSTRAINT `chk_book_stock` CHECK (`available_stock` <= `stock`),
  INDEX `idx_title` (`title`),
  INDEX `idx_author` (`author`),
  INDEX `idx_type` (`type_id`),
  INDEX `idx_series` (`series_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. BOOK GENRES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `book_genres` (
  `book_id` BIGINT UNSIGNED NOT NULL,
  `genre_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`book_id`, `genre_id`),
  FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`genre_id`) REFERENCES `genres`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. TRANSACTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS `transactions` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `book_id` BIGINT UNSIGNED NOT NULL,
  `borrowing_date` DATE,
  `due_date` DATE,
  `return_date` DATE,
  `status` ENUM('pending', 'borrowed', 'returned', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`book_id`) REFERENCES `books`(`id`),
  INDEX `idx_user` (`user_id`),
  INDEX `idx_book` (`book_id`),
  INDEX `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7A. CHAPTERS (Multi-chapter support per parent novel)
-- ============================================================================

CREATE TABLE IF NOT EXISTS `chapters` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `novel_id` BIGINT UNSIGNED NOT NULL,
  `chapter_number` INT UNSIGNED NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `publication_status` ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`novel_id`) REFERENCES `books`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `uq_novel_chapter` (`novel_id`, `chapter_number`),
  INDEX `idx_chapter_novel_status` (`novel_id`, `publication_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7B. READING PROGRESS (Per-user, per-novel reading position)
-- ============================================================================

CREATE TABLE IF NOT EXISTS `reading_progress` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `novel_id` BIGINT UNSIGNED NOT NULL,
  `chapter_id` BIGINT UNSIGNED NULL,
  `last_read_position` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`novel_id`) REFERENCES `books`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`chapter_id`) REFERENCES `chapters`(`id`) ON DELETE SET NULL,
  UNIQUE KEY `uq_user_novel_progress` (`user_id`, `novel_id`),
  INDEX `idx_progress_novel` (`novel_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. REPORTING VIEWS
-- ============================================================================

CREATE OR REPLACE VIEW `book_catalog` AS
SELECT
  b.id,
  b.title,
  s.title AS series_title,
  b.volume_number,
  bt.name AS type,
  b.author,
  b.illustrator,
  b.publisher,
  b.release_year,
  b.cover_url,
  b.stock,
  b.available_stock,
  CASE
    WHEN b.available_stock > 0 THEN 'Available'
    ELSE 'Unavailable'
  END AS availability
FROM `books` b
LEFT JOIN `book_series` s ON b.series_id = s.id
JOIN `book_types` bt ON b.type_id = bt.id;

CREATE OR REPLACE VIEW `book_genre_details` AS
SELECT
  b.id AS book_id,
  b.title,
  GROUP_CONCAT(g.name ORDER BY g.name SEPARATOR ', ') AS genres
FROM `books` b
LEFT JOIN `book_genres` bg ON b.id = bg.book_id
LEFT JOIN `genres` g ON bg.genre_id = g.id
GROUP BY b.id, b.title;

CREATE OR REPLACE VIEW `transaction_details` AS
SELECT
  t.id,
  u.full_name,
  u.student_number,
  b.title,
  t.borrowing_date,
  t.due_date,
  t.return_date,
  t.status
FROM `transactions` t
JOIN `users` u ON t.user_id = u.id
JOIN `books` b ON t.book_id = b.id;

-- ============================================================================
-- 9. ATOMIC STORED PROCEDURES
-- ============================================================================

DROP PROCEDURE IF EXISTS `sp_request_borrow`;
DROP PROCEDURE IF EXISTS `sp_approve_borrow`;
DROP PROCEDURE IF EXISTS `sp_reject_borrow`;
DROP PROCEDURE IF EXISTS `sp_admin_create_borrowing`;
DROP PROCEDURE IF EXISTS `sp_return_book`;

DELIMITER //

CREATE PROCEDURE `sp_request_borrow`(
  IN `p_user_id` BIGINT UNSIGNED,
  IN `p_book_id` BIGINT UNSIGNED,
  IN `p_due_date` DATE,
  OUT `p_new_tx_id` BIGINT UNSIGNED
)
BEGIN
  DECLARE `v_available` INT UNSIGNED DEFAULT 0;
  DECLARE `v_book_exists` INT DEFAULT 0;
  DECLARE `v_dup_count` INT DEFAULT 0;
  DECLARE `v_user_active` TINYINT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT COALESCE(MAX(`is_active`), 0) INTO `v_user_active`
  FROM `users`
  WHERE `id` = `p_user_id`;

  IF `v_user_active` <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inactive or missing user account cannot borrow books.';
  END IF;

  IF `p_due_date` <= CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Due date must be later than today.';
  END IF;

  IF `p_due_date` > DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Borrowing duration cannot exceed 30 days.';
  END IF;

  SELECT COUNT(*), COALESCE(MAX(`available_stock`), 0)
  INTO `v_book_exists`, `v_available`
  FROM `books`
  WHERE `id` = `p_book_id`
  FOR UPDATE;

  IF `v_book_exists` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Book not found.';
  END IF;

  IF `v_available` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This book currently has no available copies in stock.';
  END IF;

  SELECT COUNT(*)
  INTO `v_dup_count`
  FROM `transactions`
  WHERE `user_id` = `p_user_id`
    AND `book_id` = `p_book_id`
    AND `status` IN ('pending', 'borrowed')
  FOR UPDATE;

  IF `v_dup_count` > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You already have an active request or loan for this book.';
  END IF;

  INSERT INTO `transactions` (`user_id`, `book_id`, `borrowing_date`, `due_date`, `status`)
  VALUES (`p_user_id`, `p_book_id`, CURDATE(), `p_due_date`, 'pending');

  SET `p_new_tx_id` = LAST_INSERT_ID();
  COMMIT;
END //

CREATE PROCEDURE `sp_approve_borrow`(
  IN `p_tx_id` BIGINT UNSIGNED,
  IN `p_due_date` DATE
)
BEGIN
  DECLARE `v_book_id` BIGINT UNSIGNED DEFAULT NULL;
  DECLARE `v_status` VARCHAR(20) DEFAULT NULL;
  DECLARE `v_current_due` DATE DEFAULT NULL;
  DECLARE `v_available` INT UNSIGNED DEFAULT 0;
  DECLARE `v_effective_due` DATE DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT `book_id`, `status`, `due_date`
  INTO `v_book_id`, `v_status`, `v_current_due`
  FROM `transactions`
  WHERE `id` = `p_tx_id`
  FOR UPDATE;

  IF `v_book_id` IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transaction not found.';
  END IF;

  IF `v_status` <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only pending requests can be approved.';
  END IF;

  SELECT `available_stock`
  INTO `v_available`
  FROM `books`
  WHERE `id` = `v_book_id`
  FOR UPDATE;

  IF `v_available` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot approve request: no copies remain in available stock.';
  END IF;

  SET `v_effective_due` = COALESCE(
    `p_due_date`,
    IF(`v_current_due` IS NOT NULL AND `v_current_due` > CURDATE(), `v_current_due`, DATE_ADD(CURDATE(), INTERVAL 7 DAY))
  );

  UPDATE `books`
  SET `available_stock` = `available_stock` - 1
  WHERE `id` = `v_book_id`;

  UPDATE `transactions`
  SET `borrowing_date` = CURDATE(),
      `due_date` = `v_effective_due`,
      `status` = 'borrowed'
  WHERE `id` = `p_tx_id`;

  COMMIT;
END //

CREATE PROCEDURE `sp_reject_borrow`(
  IN `p_tx_id` BIGINT UNSIGNED
)
BEGIN
  DECLARE `v_status` VARCHAR(20) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT `status`
  INTO `v_status`
  FROM `transactions`
  WHERE `id` = `p_tx_id`
  FOR UPDATE;

  IF `v_status` IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transaction not found.';
  END IF;

  IF `v_status` <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only pending requests can be rejected.';
  END IF;

  UPDATE `transactions`
  SET `status` = 'rejected'
  WHERE `id` = `p_tx_id`;

  COMMIT;
END //

CREATE PROCEDURE `sp_admin_create_borrowing`(
  IN `p_user_id` BIGINT UNSIGNED,
  IN `p_book_id` BIGINT UNSIGNED,
  IN `p_due_date` DATE,
  OUT `p_new_tx_id` BIGINT UNSIGNED
)
BEGIN
  DECLARE `v_user_active` INT DEFAULT 0;
  DECLARE `v_book_exists` INT DEFAULT 0;
  DECLARE `v_available` INT UNSIGNED DEFAULT 0;
  DECLARE `v_dup_count` INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT COUNT(*) INTO `v_user_active`
  FROM `users`
  WHERE `id` = `p_user_id` AND `is_active` = TRUE;

  IF `v_user_active` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Selected library member was not found or is inactive.';
  END IF;

  IF `p_due_date` <= CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Due date must be later than today.';
  END IF;

  SELECT COUNT(*), COALESCE(MAX(`available_stock`), 0)
  INTO `v_book_exists`, `v_available`
  FROM `books`
  WHERE `id` = `p_book_id`
  FOR UPDATE;

  IF `v_book_exists` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Selected book was not found.';
  END IF;

  IF `v_available` = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Book stock is exhausted; cannot issue loan.';
  END IF;

  SELECT COUNT(*)
  INTO `v_dup_count`
  FROM `transactions`
  WHERE `user_id` = `p_user_id`
    AND `book_id` = `p_book_id`
    AND `status` IN ('pending', 'borrowed')
  FOR UPDATE;

  IF `v_dup_count` > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Member already has an active request or loan for this book.';
  END IF;

  UPDATE `books`
  SET `available_stock` = `available_stock` - 1
  WHERE `id` = `p_book_id`;

  INSERT INTO `transactions` (`user_id`, `book_id`, `borrowing_date`, `due_date`, `status`)
  VALUES (`p_user_id`, `p_book_id`, CURDATE(), `p_due_date`, 'borrowed');

  SET `p_new_tx_id` = LAST_INSERT_ID();
  COMMIT;
END //

CREATE PROCEDURE `sp_return_book`(
  IN `p_tx_id` BIGINT UNSIGNED,
  IN `p_caller_id` BIGINT UNSIGNED,
  IN `p_is_admin` TINYINT
)
BEGIN
  DECLARE `v_owner_id` BIGINT UNSIGNED DEFAULT NULL;
  DECLARE `v_book_id` BIGINT UNSIGNED DEFAULT NULL;
  DECLARE `v_status` VARCHAR(20) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT `user_id`, `book_id`, `status`
  INTO `v_owner_id`, `v_book_id`, `v_status`
  FROM `transactions`
  WHERE `id` = `p_tx_id`
  FOR UPDATE;

  IF `v_owner_id` IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transaction not found.';
  END IF;

  IF `v_owner_id` <> `p_caller_id` AND `p_is_admin` <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You are not authorized to return this book.';
  END IF;

  IF `v_status` <> 'borrowed' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only currently borrowed books can be returned.';
  END IF;

  SELECT `id` INTO `v_book_id`
  FROM `books`
  WHERE `id` = `v_book_id`
  FOR UPDATE;

  UPDATE `books`
  SET `available_stock` = LEAST(`stock`, `available_stock` + 1)
  WHERE `id` = `v_book_id`;

  UPDATE `transactions`
  SET `status` = 'returned',
      `return_date` = CURDATE()
  WHERE `id` = `p_tx_id`;

  COMMIT;
END //

DELIMITER ;

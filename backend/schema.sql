-- KrishiMitra database schema.
-- Recreates the tables the backend expects. No data is included.
--
--   mysql -u root -p < backend/schema.sql
--
-- Safe to run against an empty database; it does not drop existing tables.

CREATE DATABASE IF NOT EXISTS krishimitra
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE krishimitra;

CREATE TABLE IF NOT EXISTS `users` (
  `user_id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(255) NOT NULL,
  `mobile_number` varchar(20) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('farmer','user') NOT NULL DEFAULT 'user',
  `expert_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `crop_reports` (
  `report_id` bigint NOT NULL AUTO_INCREMENT,
  `report_code` varchar(40) NOT NULL,
  `user_id` bigint NOT NULL,
  `title` varchar(160) DEFAULT NULL,
  `crop_name` varchar(120) NOT NULL,
  `crop_variety` varchar(120) DEFAULT NULL,
  `growth_stage` varchar(100) DEFAULT NULL,
  `sowing_date` date DEFAULT NULL,
  `affected_area` varchar(100) DEFAULT NULL,
  `description` longtext NOT NULL,
  `problem_started` varchar(120) DEFAULT NULL,
  `previous_treatments` longtext,
  `observations` longtext,
  `village` varchar(120) DEFAULT NULL,
  `district` varchar(120) DEFAULT NULL,
  `state` varchar(120) DEFAULT NULL,
  `gps_location` varchar(255) DEFAULT NULL,
  `status` enum('submitted','under_review','answered','resolved') DEFAULT 'submitted',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `photo_data` longblob,
  `photo_content_type` varchar(100) DEFAULT NULL,
  `photo_filename` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`report_id`),
  UNIQUE KEY `report_code` (`report_code`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `crop_reports_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `report_media` (
  `media_id` bigint NOT NULL AUTO_INCREMENT,
  `report_id` bigint NOT NULL,
  `media_type` enum('image','video') NOT NULL,
  `original_filename` varchar(255) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  `size_bytes` bigint DEFAULT NULL,
  `media_data` longblob NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`media_id`),
  UNIQUE KEY `report_id` (`report_id`),
  CONSTRAINT `report_media_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `crop_reports` (`report_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `report_diagnoses` (
  `report_id` bigint NOT NULL,
  `diagnosis_json` longtext NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`report_id`),
  CONSTRAINT `report_diagnoses_report_fk` FOREIGN KEY (`report_id`) REFERENCES `crop_reports` (`report_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `report_status_history` (
  `history_id` bigint NOT NULL AUTO_INCREMENT,
  `report_id` bigint NOT NULL,
  `changed_by` bigint NOT NULL,
  `old_status` varchar(30) DEFAULT NULL,
  `new_status` varchar(30) NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `changed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`history_id`),
  KEY `report_id` (`report_id`),
  KEY `changed_by` (`changed_by`),
  CONSTRAINT `report_status_history_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `crop_reports` (`report_id`) ON DELETE CASCADE,
  CONSTRAINT `report_status_history_ibfk_2` FOREIGN KEY (`changed_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Audit log for tracking sensitive operations
CREATE TABLE IF NOT EXISTS audit_log (
  `audit_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `action` varchar(50) NOT NULL,
  `resource_type` varchar(50) NOT NULL,
  `resource_id` bigint NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `details` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  KEY `user_id` (`user_id`),
  KEY `action` (`action`),
  KEY `created_at` (`created_at`),
  KEY `resource_type_resource_id` (`resource_type`, `resource_id`),
  CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Index to improve query performance for recent audit entries
CREATE INDEX `idx_audit_recent` ON `audit_log` (`created_at` DESC);

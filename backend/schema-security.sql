-- ======================================================================
-- KrishiMitra Database Security Migration Script
-- ======================================================================
--
-- Purpose: Create dedicated database user and enable TLS encryption
-- Run this BEFORE deploying to production on a manually managed MySQL server:
--   mysql -u root -p < backend/schema-security.sql
--
-- Docker Compose does NOT run this file. The MySQL image creates the user from
-- MYSQL_USER/MYSQL_PASSWORD, and backend/docker/security-grants.sh then limits
-- that user to SELECT, INSERT, UPDATE and DELETE.
--
-- IMPORTANT:
-- 1. Replace YOUR_STRONG_PASSWORD_HERE with an actual secure password
-- 2. After creating the user, update backend/src/main/resources/db.properties:
--    db.user=krishimitra_user
--    db.password=YOUR_STRONG_PASSWORD_HERE
-- 3. Set environment variables:
--    export DB_USER=krishimitra_user
--    export DB_PASSWORD=YOUR_STRONG_PASSWORD_HERE
--
-- ======================================================================

-- ======================================================================
-- STEP 1: Create dedicated database user with minimum privileges
-- ======================================================================
--
-- SECURITY: DO NOT USE 'root' user in production!
-- This creates a user with ONLY necessary permissions:
--   - SELECT: Read crop reports and user info
--   - INSERT: Create new reports and register users
--   - UPDATE: Update report status and user profiles
--   - DELETE: Delete own reports and accounts (with cascade handling)
--
-- No permissions for: DROP, ALTER, GRANT, SUPER, RELOAD, etc.
--

CREATE USER IF NOT EXISTS 'krishimitra_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD_HERE';

GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'krishimitra_user'@'localhost';

FLUSH PRIVILEGES;

-- ======================================================================
-- STEP 2: Verify permissions
-- ======================================================================
--
-- Verify by disconnecting as root and reconnecting as krishimitra_user:
-- USE krishimitra;
-- SELECT * FROM crop_reports LIMIT 1;  -- Should work (SELECT)
-- DELETE FROM crop_reports WHERE report_id = 1;  -- Should work (DELETE)
-- DROP TABLE crop_reports;  -- Should FAIL with "ERROR 1142: Command denied"
-- ALTER TABLE users ADD COLUMN test_column VARCHAR(10);  -- Should FAIL
-- GRANT ALL ON *.* TO 'root'@'%';  -- Should FAIL
-- ======================================================================

-- ======================================================================
-- STEP 3: Enable TLS for database connections (already configured in code)
-- ======================================================================
--
-- The application uses: useTLS=true&requireTLS=true
-- MySQL server must have SSL certificates configured:
--
-- 1. Generate self-signed certificate (for development):
--    openssl req -x509 -newkey rsa:2048 -keyout /etc/mysql/mysql-ca.pem -out /etc/mysql/mysql-ca.pem -days 365 -nodes
--    sudo systemctl restart mysql
--
-- 2. Or use Let's Encrypt (for production):
--    sudo certbot certonly --standalone -d your-mysql-domain.com
--    Symlink certificate to MySQL config
-- ======================================================================

-- ======================================================================
-- STEP 4: Add database optimizations (for production performance)
-- ======================================================================
--
-- These indexes improve query performance for frequently accessed data:
--

-- MySQL does not support CREATE INDEX IF NOT EXISTS. Run each statement once.
-- Add index for faster user report lookups
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_crop_reports_user_id ON crop_reports(user_id);
CREATE INDEX idx_crop_reports_status ON crop_reports(status);
CREATE INDEX idx_crop_reports_created_at ON crop_reports(created_at);

-- Add indexes for status history queries
CREATE INDEX idx_report_status_history_report_id ON report_status_history(report_id);
CREATE INDEX idx_report_status_history_changed_by ON report_status_history(changed_by);

-- ======================================================================
-- STEP 5: Create audit log table (if not exists)
-- ======================================================================
--
-- Note: This is optional - AuditLogger.java also creates via INSERT statements
-- For SQL-based audit storage (alternative to file-based logging):
--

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
  KEY `idx_audit_user_id` (`user_id`),
  KEY `idx_audit_resource` (`resource_type`, `resource_id`),
  KEY `idx_audit_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================================================================
-- STEP 6: Done
-- ======================================================================
-- Reconnect as krishimitra_user and test SELECT/INSERT/UPDATE/DELETE on your
-- own tables. DROP/ALTER/GRANT must fail for this user.

SELECT 'Security migration completed successfully!' AS message;

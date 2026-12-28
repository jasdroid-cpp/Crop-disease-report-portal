#!/bin/bash

# Script to verify TiDB schema was created
# Run with: mysql -h crash-mitra-db.up.railway.app -u yFJAKJMQqWXk1tX.krishimitra_user -p

echo "Verifying TiDB tables..."
echo ""

mysql -h crash-mitra-db.up.railway.app -u yFJAKJMQqWXk1tX.krishimitra_user -p krishimitra <<EOF

\echo "=== Users Table ==="
SELECT COUNT(*) as user_count FROM users;
SHOW CREATE TABLE users\G

\echo ""
\echo "=== Crop Reports Table ==="
SELECT COUNT(*) as report_count FROM crop_reports;
SHOW CREATE TABLE crop_reports\G

\echo ""
\echo "=== AI Chat History Table ==="
SELECT COUNT(*) as chat_count FROM ai_chat_history;
SHOW CREATE TABLE ai_chat_history\G

\echo ""
\echo "=== All Tables ==="
SHOW TABLES;

EOF

echo ""
echo "✅ Schema verification complete!"

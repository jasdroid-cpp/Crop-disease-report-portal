# ⚠️ TiDB Cloud Username Prefix Fix (Immediate)

## The Error You Got

```
Query Failed: User name must start with `yFJAKJMQqWXk1tX.`
```

## The Solution

TiDB Cloud **enforces** username prefixes. Your username must be:
```
{CLUSTER_PREFIX}.{username}
```

Your actual prefix: **`yFJAKJMQqWXk1tX.`** (from the error message)

---

## ✅ Do THIS NOW (3 steps)

### 1. Delete the wrong user (if exists)

In TiDB Cloud SQL Editor:
```sql
DROP USER IF EXISTS 'krishimitra_user'@'%';
```

### 2. Create user WITH prefix

```sql
-- Use the prefix from TiDB Cloud dashboard
CREATE USER IF NOT EXISTS 'yFJAKJMQqWXk1tX.krishimitra_user'@'%'
  IDENTIFIED BY 'YOUR_STRONG_PASSWORD_HERE';

GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'yFJAKJMQqWXk1tX.krishimitra_user'@'%';

FLUSH PRIVILEGES;

-- Then create database (if not already done)
CREATE DATABASE IF NOT EXISTS krishimitra
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE krishimitra;
```

### 3. Import schema

```bash
# Option: Execute in TiDB SQL Editor
# Open: backend/schema.sql
# Copy all content to TiDB SQL Editor and run
```

---

## ✅ What Already Fixed (These files are updated)

1. **`backend/src/main/resources/db.properties.example`** - Updated with prefix warning
2. **`backend/src/main/resources/db.properties`** - Updated to use `TIDB_USERNAME`
3. **`deployment/DEPLOYMENT-GUIDE-FIXED.md`** - Updated with prefix instructions

---

## ✅ Next Steps (Render Environment Variables)

When you set up Render, use `TIDB_USERNAME` (with prefix):

```bash
TIDB_HOST=crash-mitra-db.up.railway.app
TIDB_USERNAME=yFJAKJMQqWXk1tX.krishimitra_user  # <-- With prefix!
TIDB_PASSWORD=YOUR_PASSWORD
```

---

## 📚 Reference

TiDB Cloud Reference: https://docs.pingcap.com/tidbcloud/select-cluster-tier#user-name-prefix

**Key point:** Every TiDB Cloud cluster has a unique prefix. The prefix is automatically added when you create a user in TiDB Cloud dashboard. Do not add it manually - it's enforced.

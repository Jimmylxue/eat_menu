#!/bin/sh
set -eu

echo "正在检查数据库迁移..."
node /app/api/dist/db/migrate.js

echo "正在启动家味..."
exec node /app/api/dist/main.js
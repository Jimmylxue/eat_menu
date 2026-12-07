#!/bin/sh
set -eu

ROOT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT_DIR/.env"
  set +a
fi

MYSQL_PREFIX=${MYSQL_PREFIX:-/opt/homebrew/opt/mysql@8.4}
SOCKET=${MYSQL_SOCKET:-/tmp/eatmenu-mysql.sock}
PORT=${DB_PORT:-${MYSQL_DEV_PORT:-3307}}
DATA_DIR="$ROOT_DIR/data/mysql-dev"

if [ ! -x "$MYSQL_PREFIX/bin/mysqld" ]; then
  echo "找不到 MySQL 8.4：${MYSQL_PREFIX}"
  echo "请安装 mysql@8.4，或用 docker compose up -d mysql 启动数据库。"
  exit 1
fi

mkdir -p "$DATA_DIR" "$ROOT_DIR/data/uploads"

if [ -S "$SOCKET" ] && "$MYSQL_PREFIX/bin/mysqladmin" --socket="$SOCKET" ping >/dev/null 2>&1; then
  echo "MySQL 已在运行（socket: ${SOCKET}）"
  exit 0
fi

if [ ! -d "$DATA_DIR/mysql" ]; then
  echo "初始化项目独立的 MySQL 数据目录..."
  "$MYSQL_PREFIX/bin/mysqld" \
    --initialize-insecure \
    --basedir="$MYSQL_PREFIX" \
    --datadir="$DATA_DIR"
fi

echo "启动 MySQL（端口 ${PORT}）..."
nohup "$MYSQL_PREFIX/bin/mysqld" \
  --basedir="$MYSQL_PREFIX" \
  --datadir="$DATA_DIR" \
  --port="$PORT" \
  --socket="$SOCKET" \
  --pid-file="$DATA_DIR/mysqld.pid" \
  --log-error="$DATA_DIR/error.log" \
  --bind-address=127.0.0.1 \
  --mysqlx=OFF \
  >"$DATA_DIR/console.log" 2>&1 &

attempt=0
while [ "$attempt" -lt 30 ]; do
  if "$MYSQL_PREFIX/bin/mysqladmin" --socket="$SOCKET" ping >/dev/null 2>&1; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 1
done

if ! "$MYSQL_PREFIX/bin/mysqladmin" --socket="$SOCKET" ping >/dev/null 2>&1; then
  echo "MySQL 启动失败，请查看 ${DATA_DIR}/error.log"
  exit 1
fi

DB_NAME=${DB_NAME:-eatmenu}
DB_USER=${DB_USER:-eatmenu}
DB_PASSWORD=${DB_PASSWORD:-eatmenu_dev}

"$MYSQL_PREFIX/bin/mysql" --socket="$SOCKET" -u root <<SQL
CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'127.0.0.1';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'localhost';
FLUSH PRIVILEGES;
SQL

echo "MySQL 已就绪：127.0.0.1:${PORT} / ${DB_NAME}"
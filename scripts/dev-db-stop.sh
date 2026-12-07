#!/bin/sh
set -eu

MYSQL_PREFIX=${MYSQL_PREFIX:-/opt/homebrew/opt/mysql@8.4}
SOCKET=${MYSQL_SOCKET:-/tmp/eatmenu-mysql.sock}

if [ ! -S "$SOCKET" ]; then
  echo "MySQL 没有在运行"
  exit 0
fi

"$MYSQL_PREFIX/bin/mysqladmin" --socket="$SOCKET" -u root shutdown
echo "MySQL 已停止"
# 家味 EatMenu

> 一家人的共享菜谱与点菜小应用。记下家里会做的菜，想起好久没吃的那一道。

家里会做的菜其实很多，只是时间久了大家会忘。家味不是外卖式的点餐工具，而是一份全家共同维护的「家庭菜单」：

- 谁都可以添加、编辑菜品，卡片上会显示「由谁添加」
- 每道菜记录做过几次、上次吃是什么时候、多久没吃
- 想吃时轻量点菜，当天做饭的人打开订单看板就能看到
- 决定不出来时，「今天吃什么」按「越久没吃越容易被抽中」的权重摇一道
- 可选手动维护食材库，为菜品补充所需食材，为以后的买菜清单留好数据

移动端 Web 优先：底部导航、手机宽度布局，桌面端只做居中展示。

---

## 功能

| 模块 | 功能 |
|---|---|
| 账号与家庭 | 注册/登录、创建家庭、邀请码加入、成员管理、重置成员密码、修改密码 |
| 菜品库 | 新增/编辑/归档、分类标签、备注、照片可选、搜索筛选排序、创建人展示 |
| 食材 | 食材库维护、菜品所需食材（数量/单位/备注，选填） |
| 点菜 | 点菜篮、日期/餐次、整单与单菜备注、待做/已上桌/已取消 |
| 餐桌回忆 | 今天/明天菜单、好久没吃、最近添加、本月最常做 |
| 今天吃什么 | 按分类抽取 1-3 道、避开最近吃过的、加权随机、一键加入点菜篮 |
| 心愿单 | 想吃但家里还没做过的菜，可一键转为正式菜品 |

暂未包含：每周排期、按食材自动生成买菜清单、评分评论、微信/邮件提醒、小程序、多家庭切换。

---

## 技术栈

- 前端：React + TypeScript + Vite + Tailwind CSS、React Router、TanStack Query
- 后端：NestJS + TypeORM + MySQL 8
- 会话：bcryptjs 密码哈希 + httpOnly Cookie 中的 JWT
- 图片：Multer + sharp，压缩为 WebP；无照片时前端按分类生成 SVG 插画
- 部署：Docker 单应用容器 + MySQL；Nest 托管前端静态文件，同源无 CORS

```
eatmenu/
├── api/        NestJS API、TypeORM 实体与迁移、测试
├── web/        React 移动端 Web
├── shared/     前后端共享枚举与类型
├── data/       本地图片上传与 MySQL 开发数据（已 gitignore）
├── scripts/    本地开发 MySQL 启停脚本
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## 快速开始

### 方式一：Docker（推荐部署）

要求：Docker + Docker Compose。

```bash
cp .env.example .env
# 编辑 .env，至少修改：
#   SESSION_SECRET=一串足够长的随机字符串
#   DB_PASSWORD / DB_ROOT_PASSWORD
#   APP_PORT（默认 3000）
#   COOKIE_SECURE=false（先用 HTTP；配好 HTTPS 后改 true）

docker compose up -d --build
```

打开 `http://localhost:3000`。

首次使用：

1. 注册一个账号
2. 选择「创建家庭」，填写家庭名称
3. 在「我的 → 家庭管理」里把邀请码发给家人
4. 家人注册后选择「加入家庭」，输入邀请码

可选演示数据（仅空数据库会写入）：

```bash
docker compose exec app node api/dist/db/seed.js
```

演示账号：`demo_a / family123`、`demo_b / family123`。

停止容器：

```bash
docker compose down          # 保留数据
docker compose down -v       # 删除 MySQL 数据，慎用
```

图片保存在 `./data/uploads`，MySQL 数据在 Docker 命名卷 `mysql_data` 中。

---

### 方式二：本地开发

要求：Node.js >= 20、MySQL 8。

#### 1. 准备 MySQL

macOS + Homebrew 用户可以直接用项目附带的独立 MySQL 8.4 脚本（数据目录 `data/mysql-dev`，端口 3307，不影响你已有的 MySQL）：

```bash
brew install mysql@8.4      # 若尚未安装
npm run db:local:start
```

或者使用你自己的 MySQL / Docker：

```bash
docker compose up -d mysql
```

> 如果使用自己的 MySQL，请在 `.env` 里调整 `DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASSWORD`、`DB_NAME`。MySQL 8.4 默认使用 `caching_sha2_password`，本项目通过 TLS 连接（`DB_SSL=true`）；如果你的环境不需要 TLS，可以改为 `DB_SSL=false`。

#### 2. 安装与启动

```bash
cp .env.example .env
# 修改 SESSION_SECRET

npm install
npm run db:migrate     # 执行 TypeORM 迁移
npm run db:seed        # 可选：写入演示数据
npm run dev            # 同时启动 API(3000) 和 Vite(5173)
```

打开 `http://localhost:5173`。手机连家里 WiFi 后，可访问 `http://<电脑局域网 IP>:5173`（开发模式）或生产构建的 `:3000`。

生产模式本地验证：

```bash
npm run build
NODE_ENV=production PORT=3000 WEB_DIST=./web/dist UPLOAD_DIR=./data/uploads node api/dist/main.js
```

---

## 常用命令

```bash
npm run dev              # 开发：迁移 + API + Web
npm run build            # 构建前后端
npm run typecheck        # 全量类型检查
npm run lint             # oxlint
npm test                 # 后端单测 + 前端单测
npm run test:e2e         # 后端端到端测试（需要 eatmenu_test 数据库）
npm run db:migrate       # 执行数据库迁移
npm run db:seed          # 空库写入演示数据
npm run db:local:start   # 启动本地独立 MySQL（Homebrew）
npm run db:local:stop    # 停止本地独立 MySQL
npm run user:reset-password -w @eatmenu/api -- <用户名>
```

### 端到端测试的准备

E2E 测试固定使用 `eatmenu_test` 数据库，并在测试前后清空该库（不会碰 `eatmenu`）。先创建数据库并授权：

```bash
mysql -u root -p <<'SQL'
CREATE DATABASE IF NOT EXISTS eatmenu_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON eatmenu_test.* TO 'eatmenu'@'127.0.0.1';
GRANT ALL PRIVILEGES ON eatmenu_test.* TO 'eatmenu'@'localhost';
FLUSH PRIVILEGES;
SQL
npm run test:e2e
```

> E2E 通过环境变量自动切换到 `eatmenu_test`，并做数据库名校验，误连开发库时会直接终止。

---

## 账号与安全

- 注册是开放的，但所有数据严格按家庭隔离；没有邀请码无法进入别人的家庭
- 家庭创建者可以重置成员密码、移除成员；被重置/移除后旧登录状态会失效
- 忘记创建者密码时，在服务器上执行：
  ```bash
  npm run user:reset-password -w @eatmenu/api -- demo_a
  ```
  会生成一个新密码并让所有旧会话失效
- 对外网开放前必须：
  - 修改演示账号密码
  - 使用强 `SESSION_SECRET`
  - 配置 HTTPS，并把 `COOKIE_SECURE` 改为 `true`
  - 不要直接暴露 MySQL 端口
- 图片访问需要登录，并校验图片所属家庭

---

## 备份与恢复

MySQL 备份：

```bash
# Docker
docker compose exec mysql sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --databases "$MYSQL_DATABASE"' > eatmenu-$(date +%F).sql

# 本地独立 MySQL
/opt/homebrew/opt/mysql@8.4/bin/mysqldump --socket=/tmp/eatmenu-mysql.sock -u root eatmenu > eatmenu-$(date +%F).sql
```

图片备份：

```bash
tar czf eatmenu-uploads-$(date +%F).tar.gz data/uploads
```

恢复时先导入 SQL，再把 `data/uploads` 放回原位置即可。

---

## 后续可以继续做

- 根据点菜订单 + 菜品食材自动生成买菜清单
- 每周菜单排期 / 家庭日历 / 今天谁掌勺
- 菜品评分、评论、多图
- PWA（添加到主屏幕）与提醒
- 多家庭切换、更多家庭管理能力

---

## 说明

- 产品暂定名「家味」，名称和视觉都可以继续调整
- UI 以手机为主，当前不做单独 PC 布局
- 照片非必填，无照片时自动使用分类手绘 SVG 占位图
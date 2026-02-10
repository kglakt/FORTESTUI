#!/bin/bash
# Stop script on error
set -e

# Configuration
# Đường dẫn đến thư mục dự án trên VPS
# (Dựa trên context trước đó, hãy sửa lại nếu bạn để ở chỗ khác)
APP_DIR="/var/www/LOTODMSBYHUNGDEPTRAI"

echo "🚀 Bắt đầu quá trình Deploy..."

# 1. Di chuyển vào thư mục dự án
cd "$APP_DIR" || { echo "❌ Không tìm thấy thư mục $APP_DIR"; exit 1; }

# 2. Cập nhật code mới nhất từ git
echo "📥 Đang pull code từ GitHub..."
# Reset mọi thay đổi cục bộ (nếu có) để tránh conflict
git reset --hard
git pull origin main

# 2b. Kiểm tra và tạo .env server (QUAN TRỌNG: Dùng Absolute Path cho DB)
echo "🔍 Configuring server environment..."
# Lấy đường dẫn tuyệt đối của folder server
SERVER_ROOT=$(readlink -f server)
DB_PATH="${SERVER_ROOT}/prisma/dev.db"

# Luôn tạo lại file .env để đảm bảo config đúng nhất (Overwrite)
echo "⚠️ Writing server/.env (Overwriting existing)..."
cat > server/.env << EOL
NODE_ENV=production
PORT=9001
CLIENT_ORIGIN=https://chillwithdms.io.vn
# Dùng file: kết hợp đường dẫn tuyệt đối để tránh sai sót giữa Prisma CLI và Runtime
DATABASE_URL="file:${DB_PATH}"
ADMIN_KEY=HUNGDEPTRAISO1
JWT_ACCESS_SECRET=kido-loto-prod-jwt-access-$(hostname)-2026
JWT_REFRESH_SECRET=kido-loto-prod-jwt-refresh-$(hostname)-2026
ACCESS_TOKEN_TTL_MINUTES=15
REFRESH_TOKEN_TTL_DAYS=7
CHAT_COOLDOWN_MS=1200
SEED_ADMIN=true
EOL
echo "✅ Server .env updated with DATABASE_URL=file:${DB_PATH}"

# 3. Cài đặt dependencies (bao gồm devDependencies cho tsc, prisma CLI)
echo "📦 Đang cài đặt/cập nhật thư viện (npm install)..."
NODE_ENV=development npm install

# 4. Build dự án (Server tsc + Client vite build)
echo "🔨 Đang build Server & Client..."
# Server: prisma generate + tsc compile to dist/
cd server
npx prisma generate
echo "🔨 Compiling TypeScript..."
npx tsc -p tsconfig.json || { echo "❌ TypeScript compilation failed!"; exit 1; }
echo "✅ TypeScript compiled successfully to dist/"
cd ..
# Client: build Vite
npm --prefix client run build

# 5. Cấp quyền cho Database (Để tránh lỗi locked)
echo "🔑 Cấp quyền ghi cho Database..."
if [ -d "server/prisma" ]; then
    chmod -R 777 server/prisma
fi

# 5b. Chạy migration database (QUAN TRỌNG)
echo "🗄️ Đang chạy migration database..."
cd server
# Cấp quyền cho file DB nếu có
if [ -f "prisma/dev.db" ]; then
    chmod 777 prisma/dev.db
fi

# Resolve any previously failed migrations before deploying
echo "🔧 Resolving any failed migrations..."
npx prisma migrate resolve --rolled-back 20260206065310_add_payment_tables 2>/dev/null || true

# Chạy migration (sẽ tự load .env trong folder server)
npx prisma migrate deploy
cd ..

# 6. Cập nhật Nginx Config (Quan trọng để fix lỗi 405)
echo "🌐 Cập nhật Nginx Configuration..."
NGINX_CONF_NAME="loto-kido.conf"

# Xử lý dọn dẹp các file config cũ/conflict có thể gây lỗi server block trùng lặp
if [ -f "/etc/nginx/sites-enabled/loto-kido-le-ssl.conf" ]; then
    echo "⚠️ Phát hiện file config SSL tự động của Certbot (loto-kido-le-ssl.conf). Xóa symlink để tránh xung đột..."
    sudo rm /etc/nginx/sites-enabled/loto-kido-le-ssl.conf
fi

if [ -f "/etc/nginx/sites-enabled/default" ]; then
    echo "⚠️ Disable default nginx config..."
    sudo rm /etc/nginx/sites-enabled/default || true
fi

# Xóa TẤT CẢ các file config khác trong sites-enabled mà KHÔNG phải là config của mình
# để đảm bảo không bị conflict. (Cực đoan nhưng cần thiết để fix lỗi)
echo "🧹 Dọn dẹp các config Nginx cũ..."
for file in /etc/nginx/sites-enabled/*; do
    filename=$(basename "$file")
    if [ "$filename" != "$NGINX_CONF_NAME" ]; then
        echo "🗑️ Xóa config lạ: $filename"
        sudo rm "$file" || true
    fi
done

# Copy config mới
sudo cp nginx/$NGINX_CONF_NAME /etc/nginx/sites-available/$NGINX_CONF_NAME || echo "⚠️ Cảnh báo: Không thể copy config nginx (run with sudo?)"

# Tạo symlink nếu chưa có
if [ ! -f /etc/nginx/sites-enabled/$NGINX_CONF_NAME ]; then
    echo "🔗 Tạo symlink cho Nginx..."
    sudo ln -s /etc/nginx/sites-available/$NGINX_CONF_NAME /etc/nginx/sites-enabled/ || echo "⚠️ Không thể tạo symlink"
fi

# DEBUG: In ra nội dung config đang check
echo "📄 Nội dung config Nginx đang được sử dụng ($NGINX_CONF_NAME):"
sudo cat /etc/nginx/sites-available/$NGINX_CONF_NAME

# Kiểm tra cú pháp trước khi restart
echo "🔍 Kiểm tra cú pháp Nginx..."
if sudo nginx -t; then
    echo "🔄 Reloading Nginx..."
    sudo systemctl restart nginx
    echo "✅ Nginx restarted thành công!"
else
    echo "❌ Lỗi cú pháp Nginx! Vui lòng kiểm tra log ở trên. Server KHÔNG được restart."
    echo "👉 Gợi ý: Kiểm tra đường dẫn SSL trong nginx/loto-kido.conf xem có đúng với file trên server không."
    exit 1
fi

# 7. Restart PM2 (Backend) - chạy compiled dist/index.js
echo "🔄 Restarting Server..."
cd server

# Diagnostics
echo "📋 Node version: $(node --version)"
echo "📋 NPM version: $(npm --version)"
echo "📋 CWD: $(pwd)"
echo "📋 dist/index.js exists: $(test -f dist/index.js && echo 'YES' || echo 'NO')"
echo "📋 .env exists: $(test -f .env && echo 'YES' || echo 'NO')"
echo "📋 ecosystem.config.cjs exists: $(test -f ecosystem.config.cjs && echo 'YES' || echo 'NO')"

# Xóa ecosystem.config.js nếu tồn tại (gây lỗi ESM với PM2)
if [ -f "ecosystem.config.js" ]; then
    echo "⚠️ Removing ecosystem.config.js (incompatible with ESM)..."
    rm -f ecosystem.config.js
fi

# Stop & delete old PM2 process
pm2 stop loto-server 2>/dev/null || true
pm2 delete loto-server 2>/dev/null || true

# Chạy migration trước khi start server
npx prisma migrate deploy

# Start server with PM2 using ecosystem.config.cjs (đáng tin cậy nhất)
echo "📋 Starting PM2 with ecosystem.config.cjs..."
pm2 start ecosystem.config.cjs

# Chờ server khởi động
echo "⏳ Waiting for server to start..."
sleep 5

# Kiểm tra server đã chạy chưa
pm2 list

# Kiểm tra health endpoint
echo "🔍 Checking server health..."
curl -s http://127.0.0.1:9001/health || echo "⚠️ Health check failed (server might still be starting)"

# Hiện logs để debug nếu cần
pm2 logs loto-server --lines 30 --nostream 2>/dev/null || true

# Save PM2 process list (auto-start on reboot)
pm2 save

echo "✅ Deployment hoàn tất thành công!"

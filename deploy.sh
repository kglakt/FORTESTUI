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

# 2b. Kiểm tra và tạo .env server nếu chưa có (QUAN TRỌNG)
echo "🔍 Checking server environment config..."
if [ ! -f "server/.env" ]; then
    echo "⚠️ server/.env not found! Creating default .env..."
    cat > server/.env << EOL
NODE_ENV=production
PORT=9001
CLIENT_ORIGIN=https://chillwithdms.io.vn
DATABASE_URL="file:./dev.db"
ADMIN_KEY=HUNGDEPTRAISO1
JWT_ACCESS_SECRET=kido-loto-secret-access
JWT_REFRESH_SECRET=kido-loto-secret-refresh
ACCESS_TOKEN_TTL_MINUTES=15
REFRESH_TOKEN_TTL_DAYS=7
CHAT_COOLDOWN_MS=1200
EOL
    echo "✅ Created default server/.env"
else
    echo "✅ server/.env exists."
fi

# 3. Cài đặt dependencies
echo "📦 Đang cài đặt/cập nhật thư viện (npm install)..."
npm install

# 4. Build dự án (Server & Client)
echo "🔨 Đang build Server & Client..."
npm run build

# 5. Cấp quyền cho Database (Để tránh lỗi locked)
echo "🔑 Cấp quyền ghi cho Database..."
if [ -d "server/prisma" ]; then
    chmod -R 777 server/prisma
fi

# 5b. Chạy migration database (QUAN TRỌNG)
echo "🗄️ Đang chạy migration database..."
cd server
# Cấp quyền cho file DB nếu có
if [ -f "dev.db" ]; then
    chmod 777 dev.db
fi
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

# 7. Restart PM2 (Backend)
echo "🔄 Restarting Server..."
cd server
# Reload nếu app đang chạy, hoặc start mới nếu chưa
pm2 reload loto-server 2>/dev/null || pm2 start ecosystem.config.cjs

echo "✅ Deployment hoàn tất thành công!"

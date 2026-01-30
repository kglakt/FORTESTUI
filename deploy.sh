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

# 6. Cập nhật Nginx Config (Quan trọng để fix lỗi 405)
echo "🌐 Cập nhật Nginx Configuration..."
NGINX_CONF_NAME="loto-kido.conf"
sudo cp nginx/$NGINX_CONF_NAME /etc/nginx/sites-available/$NGINX_CONF_NAME || echo "⚠️ Cảnh báo: Không thể copy config nginx (run with sudo?)"

# Tạo symlink nếu chưa có
if [ ! -f /etc/nginx/sites-enabled/$NGINX_CONF_NAME ]; then
    echo "🔗 Tạo symlink cho Nginx..."
    sudo ln -s /etc/nginx/sites-available/$NGINX_CONF_NAME /etc/nginx/sites-enabled/ || echo "⚠️ Không thể tạo symlink"
fi

# Reload Nginx
echo "🔄 Reloading Nginx..."
if sudo nginx -t; then
    sudo systemctl restart nginx
    echo "✅ Nginx restarted thành công!"
else
    echo "❌ Lỗi cú pháp Nginx, không restart server!"
fi

# 7. Restart PM2 (Backend)
echo "🔄 Restarting Server..."
cd server
# Reload nếu app đang chạy, hoặc start mới nếu chưa
pm2 reload loto-server 2>/dev/null || pm2 start ecosystem.config.cjs

echo "✅ Deployment hoàn tất thành công!"

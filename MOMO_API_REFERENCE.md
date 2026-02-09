# 🔧 Hướng Dẫn Cấu Hình và Sử Dụng MoMo Payment

## 📋 Mục Lục
1. [Cấu hình Environment Variables](#1-cấu-hình-environment-variables)
2. [Chạy Database Migration](#2-chạy-database-migration)
3. [Cài đặt Dependencies](#3-cài-đặt-dependencies)
4. [Khởi động Server](#4-khởi-động-server)
5. [Test Tính Năng](#5-test-tính-năng)
6. [API Endpoints](#6-api-endpoints)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Cấu Hình Environment Variables

### Bước 1.1: Tạo file `.env` trong thư mục `server/`

```bash
cd server
touch .env
```

### Bước 1.2: Thêm các biến môi trường MoMo

Mở file `server/.env` và thêm:

```env
# ===== MOMO CONFIGURATION =====

# Test Environment (Sandbox)
MOMO_PARTNER_CODE=MOMOXXX        # Thay bằng Partner Code của bạn
MOMO_ACCESS_KEY=xxxxxxxxxx       # Thay bằng Access Key của bạn
MOMO_SECRET_KEY=xxxxxxxxxx       # Thay bằng Secret Key của bạn

# Endpoint
MOMO_ENDPOINT=https://test-payment.momo.vn  # Test: test-payment.momo.vn | Production: payment.momo.vn

# Callback URLs (cần có domain thật hoặc ngrok)
MOMO_IPN_URL=https://yourdomain.com/api/wallet/deposit/ipn
MOMO_REDIRECT_URL=https://yourdomain.com/wallet

# ===== DATABASE =====
DATABASE_URL=file:./dev.db

# ===== JWT SECRETS =====
JWT_ACCESS_SECRET=your-super-secret-access-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key

# ===== SERVER CONFIG =====
PORT=9001
CLIENT_ORIGIN=http://localhost:5173
ADMIN_KEY=your-admin-secret-key
```

### Bước 1.3: Nếu test trên localhost, dùng Ngrok

Để MoMo có thể gửi IPN về localhost, bạn cần public URL:

```bash
# Cài đặt ngrok
npm install -g ngrok

# Chạy ngrok
ngrok http 9001
```

Sau đó copy URL ngrok (ví dụ: `https://abc123.ngrok.io`) và cập nhật:

```env
MOMO_IPN_URL=https://abc123.ngrok.io/api/wallet/deposit/ipn
MOMO_REDIRECT_URL=https://abc123.ngrok.io/wallet
```

---

## 2. Chạy Database Migration

### Bước 2.1: Generate Prisma Client

```bash
cd server
npx prisma generate
```

### Bước 2.2: Chạy Migration

```bash
npx prisma migrate dev --name add_wallet_and_transactions
```

Lệnh này sẽ:
- Tạo bảng `Wallet` và `Transaction` trong database
- Update schema

### Bước 2.3: Kiểm tra Database

```bash
npx prisma studio
```

Mở trình duyệt tại `http://localhost:5555` để xem database.

---

## 3. Cài Đặt Dependencies

### Bước 3.1: Cài đặt packages cho server

```bash
cd server
npm install axios crypto zod
```

### Bước 3.2: Rebuild

```bash
npm run build
```

---

## 4. Khởi Động Server

### Bước 4.1: Development Mode

```bash
cd server
npm run dev
```

Bạn sẽ thấy log:

```
🤖 Transaction checker cronjob started (every 30s)
Server listening on port 9001
READY
```

### Bước 4.2: Production Mode

```bash
npm run build
npm start
```

---

## 5. Test Tính Năng

### Bước 5.1: Đăng ký/Đăng nhập

1. Mở trình duyệt: `http://localhost:5173/login`
2. Đăng nhập hoặc đăng ký tài khoản

### Bước 5.2: Vào trang Wallet

1. Truy cập: `http://localhost:5173/wallet`
2. Bạn sẽ thấy:
   - Số dư hiện tại
   - Form nạp tiền
   - Lịch sử giao dịch

### Bước 5.3: Tạo QR nạp tiền

1. Nhập số tiền: ví dụ **100,000 VNĐ**
2. Click **"Tạo QR Nạp Tiền"**
3. Quét QR bằng app MoMo (test)
4. Thanh toán

### Bước 5.4: Kiểm tra tự động cộng tiền

Sau khi thanh toán:
- **Cách 1**: IPN từ MoMo sẽ tự động gọi webhook → Tiền được cộng ngay lập tức
- **Cách 2**: Cronjob tự động check mỗi 30 giây → Phát hiện giao dịch thành công → Cộng tiền

---

## 6. API Endpoints

### 6.1. GET `/api/wallet/balance`
**Lấy số dư ví**

```bash
curl -X GET http://localhost:9001/api/wallet/balance \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Response:
```json
{
  "balance": 500000
}
```

---

### 6.2. GET `/api/wallet/transactions`
**Lấy lịch sử giao dịch**

```bash
curl -X GET "http://localhost:9001/api/wallet/transactions?limit=20" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Response:
```json
{
  "transactions": [
    {
      "id": "clxxx",
      "type": "DEPOSIT",
      "amount": 100000,
      "status": "COMPLETED",
      "description": "Nạp tiền qua MoMo",
      "balanceBefore": 0,
      "balanceAfter": 100000,
      "createdAt": "2026-02-06T10:30:00Z",
      "completedAt": "2026-02-06T10:31:00Z"
    }
  ]
}
```

---

### 6.3. POST `/api/wallet/deposit/create`
**Tạo QR thanh toán MoMo**

```bash
curl -X POST http://localhost:9001/api/wallet/deposit/create \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100000
  }'
```

Response:
```json
{
  "success": true,
  "transaction": {
    "id": "clxxx",
    "amount": 100000,
    "status": "PENDING",
    "createdAt": "2026-02-06T10:30:00Z"
  },
  "momo": {
    "qrCodeUrl": "https://test-payment.momo.vn/qr/xxx.png",
    "payUrl": "https://test-payment.momo.vn/pay/xxx",
    "deeplink": "momo://xxx",
    "applink": "https://test-payment.momo.vn/app/xxx"
  }
}
```

---

### 6.4. POST `/api/wallet/deposit/ipn`
**Webhook từ MoMo (tự động)**

MoMo sẽ gọi endpoint này khi có giao dịch thành công.

```bash
# MoMo tự động gọi, bạn không cần gọi thủ công
```

---

### 6.5. GET `/api/wallet/deposit/check/:transactionId`
**Kiểm tra trạng thái giao dịch thủ công**

```bash
curl -X GET http://localhost:9001/api/wallet/deposit/check/clxxx \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Response:
```json
{
  "transaction": {
    "id": "clxxx",
    "status": "COMPLETED",
    "amount": 100000,
    "balanceAfter": 100000
  }
}
```

---

## 7. Troubleshooting

### 7.1. Lỗi "MoMo configuration is missing"

**Nguyên nhân**: Chưa set environment variables

**Giải pháp**:
- Kiểm tra file `server/.env` đã có đầy đủ biến MoMo chưa
- Restart server sau khi sửa `.env`

---

### 7.2. Lỗi "Failed to create MoMo payment"

**Nguyên nhân**: 
- Sai `MOMO_PARTNER_CODE`, `ACCESS_KEY`, hoặc `SECRET_KEY`
- Sai endpoint (test vs production)

**Giải pháp**:
- Kiểm tra lại credentials từ MoMo Business Portal
- Đảm bảo dùng đúng endpoint test hoặc production

---

### 7.3. IPN không được gọi

**Nguyên nhân**: 
- IPN URL không public (localhost)
- Firewall chặn

**Giải pháp**:
- Dùng Ngrok để public localhost
- Hoặc deploy lên server thật (VPS, Heroku, Railway, etc.)
- Kiểm tra log server xem có nhận request từ MoMo không

---

### 7.4. Giao dịch PENDING mãi không COMPLETED

**Nguyên nhân**:
- Chưa thanh toán trên MoMo
- IPN không hoạt động
- Cronjob chưa chạy

**Giải pháp**:
- Kiểm tra log server: `🔍 Checking X pending transactions...`
- Check lại thủ công: `GET /api/wallet/deposit/check/:transactionId`
- Thanh toán lại

---

### 7.5. Tiền không cộng vào ví dù đã thanh toán

**Nguyên nhân**:
- Signature verification failed (IPN)
- Database constraint error

**Kiểm tra**:
```bash
# Xem log server
cd server
npm run dev

# Sẽ thấy log:
# ✅ Deposit completed: User xxx +100000 VND
# hoặc
# ❌ Invalid IPN signature
```

**Giải pháp**:
- Kiểm tra `SECRET_KEY` đúng chưa
- Xem log chi tiết trong console

---

## 8. Luồng Hoạt Động Tổng Thể

```
┌──────────┐
│  User    │
└────┬─────┘
     │
     │ 1. Click "Tạo QR"
     ▼
┌──────────────────┐
│  Frontend        │
│  /wallet         │
└────┬─────────────┘
     │
     │ 2. POST /api/wallet/deposit/create
     ▼
┌──────────────────┐         ┌──────────┐
│  Backend Server  │────3.──▶│   MoMo   │
│  wallet routes   │         │   API    │
└────┬─────────────┘         └────┬─────┘
     │                            │
     │ 4. Tạo transaction PENDING │
     │    Lưu vào DB              │
     │                            │
     │ 5. Trả QR code về frontend │
     │◀───────────────────────────┘
     │
     │ 6. User scan QR và thanh toán trên MoMo app
     │
     ▼
┌──────────┐
│   MoMo   │
│   App    │
└────┬─────┘
     │
     │ 7. Gửi IPN (webhook)
     ▼
┌──────────────────┐
│  POST /api/      │
│  wallet/deposit/ │
│  ipn             │
└────┬─────────────┘
     │
     │ 8. Verify signature
     │ 9. Complete transaction
     │ 10. Cộng tiền vào ví
     │
     ▼
┌──────────────────┐
│   Database       │
│   Wallet +100K   │
└──────────────────┘

     HOẶC (nếu IPN fail)

┌──────────────────┐
│   Cronjob        │
│   (30s/lần)      │
└────┬─────────────┘
     │
     │ 11. Lấy transactions PENDING
     │ 12. Query MoMo API check status
     │ 13. Nếu thành công → Complete và cộng tiền
     │
     ▼
┌──────────────────┐
│   Database       │
│   Wallet +100K   │
└──────────────────┘
```

---

## 9. Checklist Triển Khai

- [ ] Đăng ký MoMo Business account
- [ ] Lấy Test credentials (Partner Code, Access Key, Secret Key)
- [ ] Cấu hình `.env` với đầy đủ biến MoMo
- [ ] Chạy database migration
- [ ] Cài đặt dependencies (`axios`, `crypto`, `zod`)
- [ ] Setup Ngrok (nếu test localhost)
- [ ] Cập nhật IPN URL và Redirect URL
- [ ] Khởi động server
- [ ] Test tạo QR và thanh toán
- [ ] Kiểm tra IPN hoạt động
- [ ] Kiểm tra cronjob tự động check
- [ ] Test với nhiều kịch bản (thành công, thất bại, timeout)
- [ ] Chuẩn bị chuyển sang Production khi sẵn sàng

---

## 10. Lưu Ý Bảo Mật

1. **KHÔNG commit `.env` lên Git**
   ```bash
   # Thêm vào .gitignore
   echo ".env" >> .gitignore
   ```

2. **Sử dụng HTTPS cho IPN URL** (Production)
   - HTTP không được MoMo chấp nhận ở production

3. **Verify Signature** trong mọi IPN request
   - Code đã tự động verify trong `verifyIPN()`

4. **Rate Limiting**
   - Thêm rate limit cho `/api/wallet/deposit/create`
   - Tránh spam tạo QR

5. **Logging**
   - Log mọi IPN request
   - Monitor cronjob

---

## 📞 Hỗ Trợ

Nếu gặp vấn đề, kiểm tra:
- Server logs
- Database (Prisma Studio)
- MoMo Business Portal → Transaction History

Hoặc liên hệ MoMo Support: business@momo.vn

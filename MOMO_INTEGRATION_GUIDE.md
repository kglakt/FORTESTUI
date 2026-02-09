# 💰 HƯỚNG DẪN TÍCH HỢP THANH TOÁN MOMO

## 📚 Tổng Quan

Hệ thống thanh toán MoMo đã được tích hợp với các tính năng:

✅ **Tạo QR Code thanh toán MoMo**  
✅ **Tự động kiểm tra lịch sử giao dịch** (Cronjob 30s/lần)  
✅ **Tự động cộng tiền vào ví** (IPN Webhook + Cronjob)  
✅ **Quản lý ví và lịch sử giao dịch**  
✅ **UI đẹp hiển thị QR code và số dư**  

---

## 📖 Tài Liệu Chi Tiết

1. **[MOMO_BUSINESS_SETUP.md](./MOMO_BUSINESS_SETUP.md)**  
   → Hướng dẫn đăng ký MoMo Business và lấy API credentials

2. **[MOMO_API_REFERENCE.md](./MOMO_API_REFERENCE.md)**  
   → Hướng dẫn cấu hình, sử dụng API, troubleshooting

---

## 🚀 Quickstart (3 phút)

### Bước 1: Đăng ký MoMo Business (Test)
1. Truy cập: https://business.momo.vn/
2. Đăng ký tài khoản Business
3. Lấy Test credentials:
   - `MOMO_PARTNER_CODE`
   - `MOMO_ACCESS_KEY`
   - `MOMO_SECRET_KEY`

### Bước 2: Cấu hình Environment
```bash
cd server
cp .env.example .env
```

Mở `server/.env` và điền:
```env
MOMO_PARTNER_CODE=MOMOXXX
MOMO_ACCESS_KEY=your_access_key
MOMO_SECRET_KEY=your_secret_key
MOMO_ENDPOINT=https://test-payment.momo.vn
MOMO_IPN_URL=https://your-ngrok-url.ngrok.io/api/wallet/deposit/ipn
MOMO_REDIRECT_URL=https://your-ngrok-url.ngrok.io/wallet
```

### Bước 3: Chạy Migration
```bash
cd server
npx prisma generate
npx prisma migrate dev --name add_wallet_and_transactions
```

### Bước 4: Cài đặt Dependencies
```bash
npm install axios crypto zod
npm run build
```

### Bước 5: Public localhost với Ngrok (nếu test local)
```bash
# Terminal 1: Chạy ngrok
ngrok http 9001

# Copy URL ngrok (vd: https://abc123.ngrok.io)
# Cập nhật MOMO_IPN_URL và MOMO_REDIRECT_URL trong .env
```

### Bước 6: Khởi động Server
```bash
# Terminal 2: Chạy server
cd server
npm run dev
```

Bạn sẽ thấy:
```
🤖 Transaction checker cronjob started (every 30s)
Server listening on port 9001
READY
```

### Bước 7: Khởi động Client
```bash
# Terminal 3: Chạy client
cd client
npm run dev
```

### Bước 8: Test
1. Mở trình duyệt: `http://localhost:5173/login`
2. Đăng nhập
3. Vào `/wallet`
4. Nhập số tiền → Tạo QR
5. Scan QR bằng app MoMo test
6. Thanh toán
7. ✨ Tiền tự động cộng vào ví!

---

## 🏗️ Cấu Trúc Code

### Backend
```
server/src/
├── wallet/
│   ├── momo.service.ts      # Service tích hợp MoMo API
│   ├── wallet.service.ts    # Logic quản lý ví và giao dịch
│   ├── routes.ts            # API endpoints (/api/wallet/...)
│   └── cronjob.ts           # Tự động check giao dịch PENDING
├── prisma/
│   └── schema.prisma        # Database schema (Wallet, Transaction)
└── index.ts                 # Khởi động server + cronjob
```

### Frontend
```
client/src/
├── pages/
│   └── Wallet.tsx           # Trang quản lý ví, nạp tiền
└── router.tsx               # Route /wallet
```

---

## 🔧 API Endpoints

### 1. Lấy số dư ví
```
GET /api/wallet/balance
Authorization: Bearer <token>
```

### 2. Lịch sử giao dịch
```
GET /api/wallet/transactions?limit=20
Authorization: Bearer <token>
```

### 3. Tạo QR nạp tiền
```
POST /api/wallet/deposit/create
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 100000
}
```

### 4. Webhook IPN (MoMo tự động gọi)
```
POST /api/wallet/deposit/ipn
```

### 5. Check trạng thái giao dịch
```
GET /api/wallet/deposit/check/:transactionId
Authorization: Bearer <token>
```

---

## 🤖 Cronjob Tự Động

Cronjob chạy **mỗi 30 giây** để:
1. Lấy danh sách giao dịch `PENDING`
2. Query MoMo API để check status
3. Nếu thành công → Complete transaction + cộng tiền vào ví
4. Nếu thất bại → Mark FAILED
5. Nếu quá 30 phút → Tự động CANCEL

Log mẫu:
```
🔍 Checking 3 pending transactions...
✅ Transaction clxxx completed via cronjob
✅ Check complete: 2 completed, 1 failed, 0 cancelled
```

---

## 🎨 UI Features

### Trang Wallet (`/wallet`)
- **Hiển thị số dư** với animation đẹp
- **Form nạp tiền** với quick select buttons (50K, 100K, 500K...)
- **Hiển thị QR code** khi tạo thanh toán
- **Tự động check** giao dịch mỗi 3 giây
- **Lịch sử giao dịch** với badge trạng thái màu sắc
- **Responsive** mobile-friendly

---

## 📊 Database Schema

### Wallet Table
```prisma
model Wallet {
  id        String   @id @default(cuid())
  userId    String   @unique
  balance   Int      @default(0)    // VND
  updatedAt DateTime @updatedAt
  user      User     @relation(...)
}
```

### Transaction Table
```prisma
model Transaction {
  id              String   @id @default(cuid())
  userId          String
  type            String   // DEPOSIT | WITHDRAW | BET | WIN | REFUND
  amount          Int
  balanceBefore   Int
  balanceAfter    Int
  status          String   // PENDING | COMPLETED | FAILED | CANCELLED
  momoTransId     String?  @unique
  momoOrderId     String?
  momoRequestId   String?
  createdAt       DateTime @default(now())
  completedAt     DateTime?
}
```

---

## 🔐 Bảo Mật

1. ✅ **Verify Signature** từ MoMo IPN
2. ✅ **Check duplicate** `momoTransId` để tránh cộng tiền 2 lần
3. ✅ **JWT Authentication** cho tất cả API
4. ✅ **Validation** số tiền (min 10K, max 50M)
5. ✅ **Timeout** giao dịch 30 phút
6. ✅ **Secret Key** không commit lên Git

---

## ❓ Troubleshooting

### Vấn đề: IPN không được gọi
**Giải pháp**: Dùng Ngrok để public localhost

### Vấn đề: Giao dịch PENDING mãi
**Giải pháp**: Check log cronjob, hoặc gọi API check thủ công

### Vấn đề: Signature verification failed
**Giải pháp**: Kiểm tra `SECRET_KEY` đúng chưa

Xem chi tiết tại [MOMO_API_REFERENCE.md](./MOMO_API_REFERENCE.md#7-troubleshooting)

---

## 📈 Luồng Hoạt Động

```
User tạo QR
    ↓
Frontend gọi API /deposit/create
    ↓
Backend tạo transaction PENDING + gọi MoMo API
    ↓
Trả QR code về frontend
    ↓
User scan QR và thanh toán trên MoMo app
    ↓
===== 2 CÁCH TỰ ĐỘNG CỘNG TIỀN =====

CÁCH 1: IPN Webhook (Realtime)
MoMo → POST /api/wallet/deposit/ipn
    ↓
Backend verify signature
    ↓
Complete transaction + cộng tiền vào ví
    ↓
✅ DONE

CÁCH 2: Cronjob (Backup - mỗi 30s)
Cronjob query MoMo API
    ↓
Check status của các transaction PENDING
    ↓
Nếu thành công → Complete + cộng tiền
    ↓
✅ DONE
```

---

## 🎯 Next Steps

### Production Deployment
1. Đăng ký MoMo Business **Production**
2. Lấy Production credentials
3. Deploy lên VPS/Cloud (Railway, Render, Heroku...)
4. Cập nhật `MOMO_ENDPOINT` → `https://payment.momo.vn`
5. Cập nhật `MOMO_IPN_URL` và `MOMO_REDIRECT_URL` với domain thật
6. Setup HTTPS (bắt buộc cho production)
7. Monitor logs và transactions

### Tính năng mở rộng
- [ ] Rút tiền về MoMo
- [ ] Thanh toán bằng ví trong game
- [ ] Lịch sử chi tiết hơn (filter, search)
- [ ] Thông báo realtime khi nạp tiền thành công
- [ ] Admin dashboard quản lý giao dịch
- [ ] Refund tự động khi game bị hủy

---

## 📞 Liên Hệ & Support

- **MoMo Business Portal**: https://business.momo.vn/
- **MoMo Developer Docs**: https://developers.momo.vn/
- **Email**: business@momo.vn
- **Hotline**: 1900 54 54 41

---

## ⚠️ Quan Trọng

- **KHÔNG** commit file `.env` lên GitHub
- **BẮT BUỘC** verify signature từ MoMo
- **Test kỹ** trước khi lên production
- **Monitor** logs và transactions thường xuyên
- **Backup** database định kỳ

---

**✨ Chúc bạn tích hợp thành công!**

# HƯỚNG DẪN SETUP TEST ENVIRONMENT MOMO

## 🎯 MỤC TIÊU

Setup môi trường Test/Sandbox để:
- ✅ Test QR payment generation ngay lập tức (không cần chờ Production approve)
- ✅ Verify integration code hoạt động đúng
- ✅ Test toàn bộ payment flow: Create Order → QR → IPN → Wallet Credit
- ✅ Chuẩn bị UAT report để gửi MoMo

---

## 📋 BƯỚC 1: LẤY TEST CREDENTIALS TỪ M4B PORTAL

### 1.1. Truy cập M4B Portal

🔗 **URL:** https://business.momo.vn/sanpham/portal/payment-integration-center

### 1.2. Chuyển sang tab "TEST"

- ⚠️ **QUAN TRỌNG:** Click tab **"TEST"** (KHÔNG phải "Production")
- Bạn sẽ thấy 3 bước hướng dẫn

### 1.3. Hoàn tất 3 bước unlock Test Credentials

#### **Bước 1: Nhập Thông Tin Tích Hợp**
- Điền form thông tin (có thể để trống một số field)
- Nhấn "Lưu"

#### **Bước 2: Khởi Tạo Giao Dịch Test Đầu Tiên**
- Click vào link: https://developers.momo.vn
- Làm theo hướng dẫn tạo 1 giao dịch test mẫu
- Hoặc skip bước này nếu portal cho phép

#### **Bước 3: Lấy Test Credentials**
Sau khi hoàn tất 2 bước trên, portal sẽ hiển thị:

```
┌─────────────────────────────────────────────┐
│  TEST ENVIRONMENT CREDENTIALS                │
├─────────────────────────────────────────────┤
│  Partner Code:  MOTOxxxxx (hoặc tương tự)   │
│  Access Key:    xxxxxxxxxx                   │
│  Secret Key:    xxxxxxxxxx                   │
│  Public Key:    -----BEGIN PUBLIC KEY----- │
│                 ...                          │
│                 -----END PUBLIC KEY-----    │
└─────────────────────────────────────────────┘
```

**🚨 LƯU Ý:** Test credentials sẽ KHÁC hoàn toàn với Production credentials (MOMO3XJK20260206)

### 1.4. Copy Credentials

Sao chép toàn bộ thông tin và giữ an toàn.

---

## 📋 BƯỚC 2: CẬP NHẬT SERVER CONFIGURATION

### 2.1. Backup Production Config

```powershell
# Sao lưu .env hiện tại
Copy-Item server\.env server\.env.production.backup
```

### 2.2. Tạo file `.env.test`

Tạo file mới: `server/.env.test` với nội dung:

```bash
# ============================================
# MOMO TEST ENVIRONMENT CONFIGURATION
# ============================================

# Endpoint cho Test/Sandbox
MOMO_BASE_URL=https://test-payment.momo.vn

# Test Credentials (Lấy từ M4B Portal tab TEST)
MOMO_PARTNER_CODE=YOUR_TEST_PARTNER_CODE_HERE
MOMO_ACCESS_KEY=YOUR_TEST_ACCESS_KEY_HERE
MOMO_SECRET_KEY=YOUR_TEST_SECRET_KEY_HERE

# Public Key (Dùng cho RSA encryption - nếu cần)
MOMO_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----
YOUR_TEST_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----"

# Callback URLs (dùng ngrok hoặc localhost tunnel)
# Lưu ý: Test environment có thể cần public URL cho IPN
MOMO_IPN_URL=https://your-ngrok-url.ngrok.io/api/webhooks/momo
MOMO_REDIRECT_URL=https://your-ngrok-url.ngrok.io/wallet

# Timeout & Cron Settings (giữ nguyên)
MOMO_TIMEOUT_MS=30000
MOMO_RECONCILE_CRON=*/2 * * * *
MOMO_RECONCILE_MIN_AGE_MS=300000
MOMO_RECONCILE_EXPIRE_AGE_MS=1800000

# IP Whitelist - Test environment thường allow all
MOMO_IP_WHITELIST=
MOMO_SKIP_IP_CHECK=true

# ============================================
# DATABASE (giữ nguyên hoặc dùng test DB)
# ============================================
DATABASE_URL="file:./dev.db"

# ============================================
# OTHER SETTINGS (giữ nguyên từ .env gốc)
# ============================================
JWT_SECRET=your-jwt-secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
PORT=9001
```

### 2.3. Cập nhật server/.env với Test Credentials

**CÁCH 1: Thay thế trực tiếp trong .env**

Mở `server/.env` và cập nhật 3 dòng:

```bash
MOMO_BASE_URL=https://test-payment.momo.vn
MOMO_PARTNER_CODE=YOUR_TEST_PARTNER_CODE
MOMO_ACCESS_KEY=YOUR_TEST_ACCESS_KEY
MOMO_SECRET_KEY=YOUR_TEST_SECRET_KEY
```

**CÁCH 2: Sử dụng .env.test**

Hoặc copy nội dung từ `.env.test` → `.env`

---

## 📋 BƯỚC 3: RESTART SERVER

```powershell
cd server

# Stop server hiện tại (nếu đang chạy)
# Tìm process
$process = Get-NetTCPConnection -LocalPort 9001 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
if ($process) {
    Stop-Process -Id $process -Force
}

# Start với Test credentials
npm run dev
```

**Chờ thấy log:**
```
✅ PrismaClient initializing...
[MOMO][reconcile] cron started (*/2 * * * *)
Server listening on port 9001
READY
```

---

## 📋 BƯỚC 4: CÀI MOMO TEST APP

### 4.1. Download MoMo Test App

⚠️ **QUAN TRỌNG:** Phải dùng **MoMo Test App**, KHÔNG phải MoMo App thông thường!

**Android:**
- Download APK từ: https://developers.momo.vn/v3/vi/docs/payment/onboarding/test-instructions
- Hoặc liên hệ MoMo support để xin link download

**iOS:**
- Liên hệ MoMo support để xin TestFlight link

### 4.2. Đăng nhập Test Account

MoMo cung cấp các **Test Accounts** để test:

**📱 MoMo Test Accounts (Ví dụ):**
```
Phone: 0909000001
Password: 111111
OTP: 111111 (hoặc theo hướng dẫn)
```

📖 **Chi tiết:** https://developers.momo.vn/v3/vi/docs/payment/onboarding/test-instructions#e-wallet-test-details

---

## 📋 BƯỚC 5: TEST QR PAYMENT

### 5.1. Tạo QR Payment

1. Mở browser: http://localhost:5174/wallet
2. Nhập số tiền: `10000` VNĐ
3. Click: **"Tạo QR Nạp Tiền"**

### 5.2. Kiểm tra Response

**✅ THÀNH CÔNG nếu thấy:**
```json
{
  "resultCode": 0,
  "message": "Successful",
  "qrCodeUrl": "...",
  "deeplink": "...",
  "payUrl": "..."
}
```

**❌ NẾU VẪN LỖI Code 13:** Test credentials chưa đúng hoặc chưa unlock

### 5.3. Scan QR với MoMo Test App

1. Mở **MoMo Test App** (đã đăng nhập Test Account)
2. Màn hình chính → **Quét mã QR**
3. Scan QR code hiển thị trên website
4. Xác nhận thanh toán với PIN test: `111111`

### 5.4. Verify IPN Webhook

**Check server logs - sẽ thấy:**
```
[MOMO][IPN] Received webhook for order: ORDER_ID_xxx
[WALLET] Credited 10000 to wallet xxx, balance: xxxxx
✅ Payment processed successfully
```

**Check database:**
```sql
SELECT * FROM PaymentOrder WHERE orderId = 'ORDER_ID_xxx';
-- status = 'success', transId không null

SELECT * FROM WalletLedger ORDER BY createdAt DESC LIMIT 1;
-- amount = 10000, type = 'deposit', source = 'momo_topup'
```

---

## 📋 BƯỚC 6: TEST FULL FLOW

Test các scenarios sau:

### ✅ Scenario 1: Thanh toán thành công
- Tạo QR → Scan → Thanh toán → Verify wallet tăng

### ✅ Scenario 2: Hủy thanh toán
- Tạo QR → Scan → Hủy → Verify order status = 'failed'

### ✅ Scenario 3: QR hết hạn
- Tạo QR → Chờ 30 phút → Scan → Verify lỗi

### ✅ Scenario 4: Reconciliation
- Tạo QR → Thanh toán → Tắt server TRƯỚC khi IPN gửi đến
- Bật lại server → Chờ 2-5 phút → Verify reconcile job tự động credit

---

## 📋 BƯỚC 7: TẠO UAT REPORT

Sau khi test xong, tạo report để gửi MoMo:

### UAT Report Template

```markdown
# MOMO INTEGRATION UAT REPORT

**Partner Code (Test):** MOTOxxxxx
**Test Date:** 2026-02-06
**Tester:** [Tên bạn]

## Test Environment
- Server: Node.js v18.20.8
- Database: SQLite (Prisma)
- Endpoint: https://test-payment.momo.vn

## Test Results

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| Create QR | resultCode=0, qrCodeUrl returned | ✅ | PASS |
| Scan QR | Payment confirmation screen | ✅ | PASS |
| Complete Payment | IPN received, wallet credited | ✅ | PASS |
| Cancel Payment | Order status=failed | ✅ | PASS |
| QR Expiry | Error after 30min | ✅ | PASS |
| Reconciliation | Auto credit after server restart | ✅ | PASS |
| Signature Verify | All signatures valid | ✅ | PASS |
| Idempotency | Duplicate IPN ignored | ✅ | PASS |

## Screenshots
[Attach screenshots của QR, payment confirmation, wallet balance]

## Conclusion
✅ All test cases passed. Integration ready for Production.
```

---

## 🔄 SWITCH GIỮA TEST VÀ PRODUCTION

### Để switch về Production sau khi test xong:

```powershell
# Restore production config
Copy-Item server\.env.production.backup server\.env -Force

# Restart server
# ... (dùng lệnh restart ở Bước 3)
```

---

## ❓ TROUBLESHOOTING

### Vẫn bị Code 13 với Test Credentials?

1. **Verify endpoint:** `https://test-payment.momo.vn` (không có 's' thừa)
2. **Check Partner Code:** Phải bắt đầu bằng `MOTO` hoặc prefix khác (KHÔNG phải `MOMO3XJK20260206`)
3. **Re-generate credentials:** Vào M4B Portal → Tab TEST → Regenerate keys
4. **Liên hệ support:** merchant.care@momo.vn nếu vẫn lỗi

### IPN webhook không được gọi?

1. **Public URL:** Test environment cần public URL (dùng ngrok)
2. **Firewall:** Check firewall cho phép MoMo IPs (xem .env MOMO_IP_WHITELIST)
3. **Logs:** Check server logs xem có request từ MoMo không

### QR không hiển thị?

1. **Check response:** Xem API response có `qrCodeUrl` không
2. **Frontend:** Verify client/src/pages/Wallet.tsx render QR đúng
3. **Library:** Ensure `qrcode` library được cài: `npm install qrcode`

---

## 📞 HỖ TRỢ

**MoMo Support:**
- Hotline: 1900 636 652
- Email: merchant.care@momo.vn

**Documentation:**
- Test Instructions: https://developers.momo.vn/v3/vi/docs/payment/onboarding/test-instructions
- API Reference: https://developers.momo.vn/v3/vi/docs/payment/api/wallet/onetime

---

**Tạo:** 2026-02-06  
**Cập nhật:** Khi có test credentials

# HƯỚNG DẪN TÍCH HỢP MOMO CHÍNH THỨC

Dựa theo tài liệu: https://developers.momo.vn/v3/vi/docs/payment/onboarding/integration-process

---

## QUY TRÌNH TÍCH HỢP (5 BƯỚC)

### BƯỚC 1: ĐĂNG KÝ TÀI KHOẢN M4B (MoMo for Business)

**Link đăng ký:** https://business.momo.vn

**Điền thông tin:**
- Email công ty
- Số điện thoại
- Tên công ty
- Thông tin pháp lý (nếu có)

⏱️ **Thời gian:** 5-10 phút  
✅ **Lưu ý:** Sau khi đăng ký xong, **CÓ NGAY** Test Credentials để tích hợp!

---

### BƯỚC 2: LẤY TEST CREDENTIALS

**1. Đăng nhập M4B:**  
https://business.momo.vn

**2. Vào Payment Integration Center:**  
https://business.momo.vn/sanpham/portal/payment-integration-center

**3. Chọn "Test Environment"**

**4. Copy các thông tin sau:**
```
Partner Code: MOMOXXXX20XXXXXX
Access Key: xxxxxxxxxxxxxxxx
Secret Key: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

### BƯỚC 3: CẬP NHẬT FILE .ENV

Mở file: `server/.env`

Thay thế 3 dòng sau:
```env
MOMO_PARTNER_CODE=<Partner Code từ M4B>
MOMO_ACCESS_KEY=<Access Key từ M4B>
MOMO_SECRET_KEY=<Secret Key từ M4B>
```

**Kiểm tra endpoint:**
```env
MOMO_ENDPOINT=https://test-payment.momo.vn
MOMO_BASE_URL=https://test-payment.momo.vn
```

---

### BƯỚC 4: TEST TRÊN LOCALHOST

**1. Restart server:**
```bash
cd server
npm run dev
```

**2. Mở trình duyệt:**
```
http://localhost:5174/wallet
```

**3. Test tạo QR:**
- Nhập số tiền (VD: 50000 VNĐ)
- Click **"Tạo QR Nạp Tiền"**
- Nếu thấy QR Code hiển thị → **THÀNH CÔNG!** ✅

**4. Kiểm tra database:**
```bash
cd server
node check-orders.cjs
```

Kết quả mong đợi:
```
Order: ORDER_xxxxx
  Amount: 50.000 VNĐ
  Status: PENDING  ← Đúng rồi, đợi thanh toán!
```

---

### BƯỚC 5: TEST THANH TOÁN THỰC TẾ (SANDBOX)

**1. Tải MoMo Test App:**  
https://developers.momo.vn/v3/download/

⚠️ **Lưu ý:** Gỡ app MoMo chính thức trước khi cài test app!

**2. Tạo Test Wallet:**
- Phone: bất kỳ 10 số (VD: 0987654321)
- OTP: `000000`
- Password: `000000`
- Họ tên: bất kỳ
- Email: bất kỳ
- Giới tính: chọn Vietnam

**3. Liên kết thẻ ATM test:**
- Chọn ngân hàng: **Agribank**
- Số thẻ: `9704 05XX XXXX XXXX` (X là số bất kỳ từ 0-9)
- Tên chủ thẻ: NGUYEN VAN A
- Ngày phát hành: bất kỳ

**4. Nạp tiền vào ví test:**
- Top up → Nhập số tiền → OTP: `000000`

**5. Quét QR từ web và thanh toán:**
- Quét mã QR đã tạo ở Bước 4
- Nhập mật khẩu: `000000`
- Xác nhận thanh toán

**6. Kiểm tra backend:**
```bash
node check-orders.cjs
```

Kết quả mong đợi:
```
Order: ORDER_xxxxx
  Amount: 50.000 VNĐ
  Status: SUCCEEDED  ← Thành công!
```

Kiểm tra ví:
```
http://localhost:5174/wallet
```
→ Số dư đã tăng! ✅

---

## BƯỚC TIẾP THEO: CHUYỂN SANG PRODUCTION

Sau khi test thành công trên Sandbox:

### 1. Hoàn tất xác thực doanh nghiệp trên M4B
- Cung cấp giấy tờ pháp lý
- Ký hợp đồng với MoMo

### 2. Gửi kết quả UAT cho MoMo
- Email: merchant.care@momo.vn
- Hotline: 1900 636 652

### 3. Xin Production Credentials
- Vào M4B Portal
- Chọn "Production Environment"
- Copy credentials mới

### 4. Cập nhật .env
```env
MOMO_PARTNER_CODE=<Production Partner Code>
MOMO_ACCESS_KEY=<Production Access Key>
MOMO_SECRET_KEY=<Production Secret Key>
MOMO_BASE_URL=https://payment.momo.vn
```

### 5. Deploy lên production server!

---

## CẤU HÌNH NÂNG CAO

### IP Whitelist (Tăng bảo mật IPN)

Trong `.env`, thêm IPs của MoMo:

**Sandbox:**
```env
MOMO_ALLOWED_SOURCE_IPS=210.245.113.71,118.69.210.244,118.68.171.198
```

**Production:**
```env
MOMO_ALLOWED_SOURCE_IPS=118.69.212.158,118.69.210.244,116.103.110.134
```

### Timeout Configuration

Theo MoMo docs, timeout tối thiểu: **30 giây**

Đã config trong `.env`:
```env
MOMO_REQUEST_TIMEOUT_MS=30000
```

---

## TROUBLESHOOTING

### ❌ Lỗi "Code 13: Cấu hình doanh nghiệp không chính xác"

**Nguyên nhân:**
- Credentials chưa đúng
- Dùng test credentials cho production endpoint (hoặc ngược lại)
- Tài khoản M4B chưa được kích hoạt

**Giải pháp:**
1. Kiểm tra lại credentials từ M4B Portal
2. Đảm bảo `MOMO_BASE_URL` khớp với môi trường của credentials:
   - Test → `https://test-payment.momo.vn`
   - Production → `https://payment.momo.vn`

### ❌ QR không hiển thị

**Nguyên nhân:**
- Server chưa chạy
- Credentials thiếu hoặc sai

**Giải pháp:**
```bash
# Kiểm tra server log
cd server
npm run dev

# Kiểm tra .env
cat .env | grep MOMO_
```

### ❌ IPN không nhận được

**Nguyên nhân:**
- IPN_URL không accessible từ internet
- IP bị block

**Giải pháp:**
1. **Dùng ngrok** (cho test local):
   ```bash
   ngrok http 9001
   ```
   Copy URL ngrok vào `MOMO_IPN_URL`

2. **Hoặc dựa vào Reconciliation Cron** (đã implement):
   - Backend tự động query MoMo mỗi 2 phút
   - Không cần IPN vẫn chạy được!

---

## LIÊN HỆ HỖ TRỢ

**MoMo Support:**
- Hotline: **1900 636 652**
- Email: **merchant.care@momo.vn**
- Docs: https://developers.momo.vn/v3

**Developer Resources:**
- Test App: https://developers.momo.vn/v3/download/
- M4B Portal: https://business.momo.vn
- Integration Guide: https://developers.momo.vn/v3/vi/docs/payment/onboarding/integration-process

---

## CHECKLIST HOÀN THÀNH

- [ ] Đăng ký M4B
- [ ] Lấy Test Credentials
- [ ] Cập nhật .env
- [ ] Test tạo QR thành công (thấy QR hiển thị)
- [ ] Tải MoMo Test App
- [ ] Tạo test wallet
- [ ] Test thanh toán thành công (Status: SUCCEEDED)
- [ ] Kiểm tra số dư ví tăng
- [ ] Gửi UAT cho MoMo
- [ ] Xin Production Credentials
- [ ] Deploy production

---

**Ngày cập nhật:** 6/2/2026  
**Tài liệu tham khảo:** MoMo Developer Portal v3

# 🎯 Hướng Dẫn Đăng Ký MoMo Business và Lấy API Keys

## 📌 Bước 1: Đăng Ký Tài Khoản MoMo Business

### 1.1. Truy cập trang đăng ký
- **Website**: https://business.momo.vn/
- Click vào **"Đăng ký miễn phí"** hoặc **"Dùng thử ngay"**

### 1.2. Chuẩn bị thông tin cần thiết
Để đăng ký, bạn cần chuẩn bị:

#### Đối với **Cá nhân/Hộ kinh doanh**:
- CMND/CCCD (2 mặt)
- Ảnh chân dung
- Số điện thoại đã đăng ký MoMo
- Mã số thuế cá nhân (nếu có)

#### Đối với **Doanh nghiệp**:
- Giấy phép kinh doanh
- Quyết định thành lập
- Mã số thuế doanh nghiệp
- CMND người đại diện
- Tài khoản ngân hàng doanh nghiệp

### 1.3. Điền thông tin đăng ký
1. Chọn loại hình kinh doanh
2. Điền đầy đủ thông tin cá nhân/doanh nghiệp
3. Upload giấy tờ tùy thân
4. Xác thực số điện thoại

### 1.4. Chờ duyệt
- Thời gian duyệt: **1-3 ngày làm việc**
- MoMo sẽ gọi điện xác nhận thông tin
- Email thông báo khi tài khoản được kích hoạt

---

## 📌 Bước 2: Lấy API Credentials (Test Environment)

### 2.1. Đăng nhập vào MoMo Business Portal
- Truy cập: https://business.momo.vn/
- Đăng nhập bằng số điện thoại đã đăng ký

### 2.2. Tạo ứng dụng mới
1. Vào menu **"Tích hợp"** → **"API"**
2. Click **"Tạo ứng dụng mới"**
3. Điền thông tin:
   - **Tên ứng dụng**: "Kido Lô Tô Website"
   - **Mô tả**: "Website chơi lô tô online"
   - **Môi trường**: Chọn **"Test"** (Sandbox)
   - **Loại tích hợp**: **"Payment Gateway"**
   - **IPN URL**: `https://yourdomain.com/api/wallet/deposit/ipn`
   - **Redirect URL**: `https://yourdomain.com/wallet`

### 2.3. Lấy API Keys (Test/Sandbox)
Sau khi tạo ứng dụng, bạn sẽ nhận được:

```
Partner Code: MOMOXXX (Test)
Access Key: xxxxxxxxxxxxx
Secret Key: xxxxxxxxxxxxx
```

> ⚠️ **LƯU Ý**: Credentials này chỉ dùng cho môi trường **TEST**, chưa thể nhận tiền thật.

### 2.4. Test với Sandbox
- Endpoint Test: `https://test-payment.momo.vn`
- Bạn có thể test thanh toán với tài khoản MoMo test
- Không mất tiền thật trong môi trường test

---

## 📌 Bước 3: Chuyển sang Production (Live)

### 3.1. Hoàn thành KYC (Xác minh danh tính)
1. Upload đầy đủ giấy tờ
2. Liên hệ với MoMo support để được upgrade lên **Production**
3. Ký hợp đồng điện tử

### 3.2. Thiết lập phí giao dịch
- MoMo sẽ tính phí: **1.5% - 3%** mỗi giao dịch
- Tùy thuộc vào quy mô và doanh số

### 3.3. Lấy Production Credentials
Sau khi được duyệt, bạn sẽ nhận được credentials **PRODUCTION**:

```
Partner Code: MOMOXXXX (Live)
Access Key: xxxxxxxxxxxxx (mới)
Secret Key: xxxxxxxxxxxxx (mới)
```

### 3.4. Cập nhật môi trường
- Endpoint Production: `https://payment.momo.vn`
- Thay thế credentials test bằng production trong `.env`

---

## 📌 Bước 4: Cấu Hình Webhook (IPN)

### 4.1. Cài đặt IPN URL
IPN (Instant Payment Notification) là URL mà MoMo sẽ gọi khi có giao dịch thành công.

**Trong MoMo Business Portal**:
1. Vào **"Cài đặt"** → **"Webhook"**
2. Nhập IPN URL: `https://yourdomain.com/api/wallet/deposit/ipn`
3. Click **"Lưu"**

### 4.2. Kiểm tra IPN hoạt động
- MoMo sẽ gửi POST request đến IPN URL khi có giao dịch
- Server của bạn cần trả về status `204 No Content` để xác nhận đã nhận

### 4.3. Xử lý IPN Security
- Luôn verify **signature** trong IPN data
- Code đã có sẵn trong `momo.service.ts` → `verifyIPN()`

---

## 📌 Bước 5: Test Thanh Toán

### 5.1. Test trong Sandbox
1. Tạo QR code từ website của bạn
2. Dùng app MoMo (môi trường test) để scan
3. Thanh toán với số dư test
4. Kiểm tra webhook có nhận được không

### 5.2. Test cases cần kiểm tra
- ✅ Tạo QR thành công
- ✅ Scan QR và thanh toán
- ✅ Webhook nhận được thông báo
- ✅ Tiền được cộng vào ví
- ✅ Lịch sử giao dịch hiển thị đúng
- ✅ Cronjob tự động check giao dịch pending

---

## 📌 Liên Hệ MoMo Support

- **Email**: business@momo.vn
- **Hotline**: 1900 54 54 41
- **Chat**: Trên MoMo Business Portal
- **Tài liệu API**: https://developers.momo.vn/

---

## ⚠️ Lưu Ý Quan Trọng

1. **Bảo mật Secret Key**: 
   - KHÔNG commit secret key lên GitHub
   - Lưu trong file `.env` và add vào `.gitignore`

2. **Môi trường Test vs Production**:
   - Test: Không mất tiền thật
   - Production: Giao dịch thật, có phí

3. **Verify Signature**:
   - Luôn verify signature từ MoMo IPN
   - Tránh bị giả mạo giao dịch

4. **Timeout**:
   - QR code có thời hạn 30 phút
   - Tự động cancel giao dịch quá hạn

5. **Phí giao dịch**:
   - MoMo trừ phí từ merchant, KHÔNG trừ từ khách hàng
   - Cần tính toán vào chi phí vận hành

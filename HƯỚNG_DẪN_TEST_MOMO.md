# 🎯 HƯỚNG DẪN TEST THANH TOÁN MOMO

## ✅ HỆ THỐNG ĐÃ SẴN SÀNG!

**Server Backend**: ✅ Đang chạy ở `http://localhost:9001`  
**Client Frontend**: ✅ Đang chạy ở `http://localhost:5173`  
**Cronjob**: ✅ Tự động check giao dịch mỗi 30 giây  
**MoMo API**: ✅ Đã cấu hình với credentials thật  

---

## 🚀 CÁC BƯỚC TEST (5 PHÚT)

### **Bước 1: Truy cập trang Wallet**

Mở trình duyệt và vào:
```
http://localhost:5173/wallet
```

Nếu chưa đăng nhập, hãy đăng nhập trước tại:
```
http://localhost:5173/login
```

---

### **Bước 2: Xem số dư hiện tại**

Bạn sẽ thấy:
- 💰 **Số dư hiện tại**: 0 ₫ (nếu lần đầu)
- 📝 Form nạp tiền
- 📜 Lịch sử giao dịch (trống)

---

### **Bước 3: Tạo QR thanh toán**

1. **Nhập số tiền**: Ví dụ `100000` (100,000 VNĐ)
   - Hoặc click nút nhanh: 50K, 100K, 200K, 500K, 1M, 2M

2. **Click nút**: "Tạo QR Nạp Tiền"

3. **Màn hình sẽ hiển thị**:
   - ✅ Mã QR code lớn
   - ✅ Số tiền cần thanh toán
   - ✅ Nút "Mở ứng dụng MoMo"

---

### **Bước 4: Thanh toán qua MoMo**

**Cách 1: Dùng app MoMo trên điện thoại**
1. Mở app **MoMo** trên điện thoại
2. Click **"Quét mã QR"**
3. Quét QR code trên màn hình máy tính
4. Xác nhận thanh toán

**Cách 2: Click nút "Mở ứng dụng MoMo"** (nếu có MoMo trên máy tính)

---

### **Bước 5: Chờ tiền tự động cộng vào**

Sau khi thanh toán thành công trên MoMo:

#### **⏰ Thời gian chờ: 0-30 giây**

Hệ thống sử dụng **Cronjob tự động**:
- ✅ Chạy mỗi 30 giây
- ✅ Tự động gọi MoMo API để check giao dịch
- ✅ Nếu phát hiện thanh toán thành công → Tự động cộng tiền

**Ví dụ timeline:**
```
10:00:05 - Bạn thanh toán xong
10:00:30 - Cronjob chạy → Phát hiện giao dịch → Cộng tiền
         → Chờ 25 giây

10:00:25 - Bạn thanh toán xong
10:00:30 - Cronjob chạy → Phát hiện giao dịch → Cộng tiền
         → Chờ 5 giây
```

#### **Cách biết tiền đã cộng:**
1. Số dư trên cùng sẽ tăng lên
2. Popup thông báo: "✅ Nạp tiền thành công! +100,000 VNĐ"
3. Lịch sử giao dịch xuất hiện bản ghi mới màu xanh

---

### **Bước 6: Kiểm tra lịch sử**

Cuộn xuống phần **"Lịch sử giao dịch"**, bạn sẽ thấy:

```
💰 Nạp tiền qua MoMo - 100,000 VNĐ
   COMPLETED
   Số dư: 0 ₫ → 100,000 ₫
   +100,000 ₫
   06/02/2026 10:30:45
```

---

## 🔍 KIỂM TRA LOG SERVER

Mở cửa sổ Terminal server, bạn sẽ thấy log:

```
🔍 Checking 1 pending transactions...
✅ Transaction clxxx completed via cronjob
✅ Deposit completed: User abc123 +100000 VND
✅ Check complete: 1 completed, 0 failed, 0 cancelled
```

---

## ⚠️ LƯU Ý QUAN TRỌNG

### **1. Không có IPN Webhook (do không dùng ngrok)**
- ❌ MoMo KHÔNG gửi thông báo realtime về server
- ✅ Nhưng Cronjob vẫn tự động check và cộng tiền

### **2. Thời gian chờ 0-30 giây**
- Cronjob chạy **mỗi 30 giây**
- Tùy thời điểm bạn thanh toán, có thể chờ từ vài giây đến 30 giây
- Trung bình: **15 giây**

### **3. Nếu quá 30 giây chưa thấy tiền**
- F5 (refresh) trang
- Hoặc click nút "🔄 Làm mới" trong phần lịch sử giao dịch

### **4. Kiểm tra thủ công**
Nếu sau 1 phút vẫn chưa thấy tiền, mở Console (F12) và chạy:
```javascript
fetch('/api/wallet/balance', {
  headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
}).then(r => r.json()).then(console.log)
```

---

## 🎮 TEST CASES CẦN THỬ

### ✅ Test Case 1: Nạp tiền bình thường
- Nạp 100K → Chờ → Tiền cộng → OK

### ✅ Test Case 2: Nạp nhiều lần
- Nạp 50K → Chờ cộng → Nạp thêm 100K → Chờ cộng
- Số dư phải tăng từng bước: 0 → 50K → 150K

### ✅ Test Case 3: Hủy thanh toán
- Tạo QR → KHÔNG thanh toán
- Chờ 30 phút → Giao dịch tự động CANCEL

### ✅ Test Case 4: Thanh toán thất bại
- Nếu thanh toán lỗi → Giao dịch sẽ FAILED
- Tiền KHÔNG bị trừ

---

## 📊 KIỂM TRA DATABASE

Nếu muốn xem database trực tiếp:

```powershell
cd server
npx prisma studio
```

Mở `http://localhost:5555` → Xem bảng:
- **Wallet**: Số dư của user
- **Transaction**: Chi tiết giao dịch

---

## 🐛 TROUBLESHOOTING

### ❓ Vấn đề: Tạo QR bị lỗi "Failed to create MoMo payment"
**Nguyên nhân**: Sai credentials hoặc endpoint  
**Giải pháp**: 
- Kiểm tra `server/.env` có đúng `MOMO_PARTNER_CODE`, `ACCESS_KEY`, `SECRET_KEY` không
- Kiểm tra `MOMO_ENDPOINT=https://payment.momo.vn` (production)

### ❓ Vấn đề: QR hiển thị nhưng không scan được
**Nguyên nhân**: QR code từ MoMo không hợp lệ  
**Giải pháp**: 
- Dùng nút "Mở ứng dụng MoMo" thay vì scan
- Hoặc check log server xem có lỗi không

### ❓ Vấn đề: Thanh toán rồi nhưng không thấy tiền cộng
**Nguyên nhân**: Cronjob chưa chạy hoặc MoMo chưa xác nhận  
**Giải pháp**: 
- Chờ thêm 30 giây
- F5 trang
- Check log server: `🔍 Checking pending transactions...`
- Nếu vẫn không được, check MoMo Business Portal xem giao dịch có thành công không

### ❓ Vấn đề: Cronjob không chạy
**Nguyên nhân**: Server chưa khởi động cronjob  
**Giải pháp**: 
- Restart server
- Check log server phải thấy: `🤖 Transaction checker cronjob started (every 30s)`

---

## 🎯 KẾT LUẬN

Hệ thống đã hoạt động với:
- ✅ Tạo QR MoMo tự động
- ✅ Thanh toán qua app MoMo
- ✅ **Cronjob tự động check và cộng tiền (0-30 giây)**
- ✅ Quản lý ví và lịch sử giao dịch

**Lưu ý**: 
- Không có IPN realtime (do không dùng ngrok)
- Nhưng cronjob vẫn đảm bảo tự động 100%
- Chỉ chậm hơn 0-30 giây so với IPN

**Để có IPN realtime** (cộng tiền trong 1-2 giây):
- Cần đăng ký tài khoản ngrok miễn phí
- Hoặc deploy lên server có domain thật

---

## 📞 HỖ TRỢ

Nếu có lỗi, check:
1. Log server (terminal đang chạy `npm run dev`)
2. Console trình duyệt (F12)
3. File `MOMO_API_REFERENCE.md` phần Troubleshooting

**Chúc bạn test thành công!** 🎉

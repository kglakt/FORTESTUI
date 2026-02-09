# 📋 HỆ THỐNG NẠP ĐIỂM THỦ CÔNG - BẦU CUA

## 🎯 TÓM TẮT CHỨC NĂNG

Hệ thống nạp điểm thủ công cho phép:
- ✅ Người chơi vào phòng với **0 điểm** (không còn auto +6 điểm)
- ✅ Host/Admin **cộng điểm thủ công** cho từng người chơi
- ✅ Người chơi xem **hướng dẫn nạp điểm** qua QR code (1 điểm = 1,000đ)
- ✅ Host bấm **"Tổng kết điểm"** → Hiển thị bảng điểm → Reset về 0
- ✅ Nhật ký đầy đủ mọi thao tác cộng điểm

---

## 📂 CÁC FILE ĐÃ THAY ĐỔI

### Backend (4 files)

#### 1. `server/src/socket/baucua/types.ts`
```typescript
// Đổi điểm khởi tạo
export const INITIAL_POINTS = 0; // Thay vì 6
```

#### 2. `server/src/socket/baucua/validation.ts`
```typescript
// Thêm schema cho cộng điểm
export const addPointsSchema = z.object({
    targetUserId: z.string().min(1),
    amount: z.number().int().min(1).max(1000),
});
```

#### 3. `server/src/socket/baucua/handlers.ts`
**Thêm event listener:**
```typescript
socket.on("bc:add_points", async (payload) => {
    // Kiểm tra host
    // Cộng điểm cho targetUserId
    // Ghi audit log
    // Broadcast room state
});
```

**Sửa event `bc:end_room`:**
```typescript
socket.on("bc:end_room", async () => {
    // Tính tổng kết điểm
    // Emit bc:room_ended với settlements
    // Reset tất cả điểm về 0
    // Broadcast room state mới
});
```

### Frontend (4 files)

#### 4. `client/src/components/BauCua/PlayersList.tsx`
**Thêm:**
- State: `addingPointsFor`, `showDepositModal`
- Props: `onAddPoints?: (userId, amount) => void`
- UI Host: Nút "💰 +" để cộng điểm (inline input)
- UI Player: Nút "💰 NẠP ĐIỂM" → Modal QR code

**Modal nạp điểm hiển thị:**
- QR code từ `/deposit/bank-qr-deposit.png`
- Quy đổi: 1 điểm = 1,000đ
- Hướng dẫn: Nội dung CK = Tên tài khoản

#### 5. `client/src/components/BauCua/useBauCuaSocket.ts`
```typescript
// Thêm function
const addPoints = useCallback((targetUserId: string, amount: number) => {
    socketRef.current?.emit("bc:add_points", { targetUserId, amount });
}, []);

// Export
return { ..., addPoints };
```

#### 6. `client/src/components/BauCua/HostControls.tsx`
```tsx
{/* Đổi text */}
<button onClick={onEndRoom}>
    📊 Tổng kết điểm {/* Thay vì "Kết thúc phòng" */}
</button>
```

#### 7. `client/src/pages/baucua/BauCuaRoom.tsx`
```tsx
// Lấy addPoints từ hook
const { ..., addPoints } = useBauCuaSocket();

// Truyền vào PlayersList
<PlayersList
    {...props}
    onAddPoints={addPoints}
/>
```

### Assets

#### 8. `client/public/deposit/` (folder mới)
- Chứa file `bank-qr-deposit.png` (QR code ngân hàng)
- File `README.md` hướng dẫn setup

---

## 🔧 HƯỚNG DẪN SETUP

### Bước 1: Lưu QR Code

1. **Lưu ảnh QR** từ attachment (TRẦN CHẤN HƯNG - ****164)
2. **Đổi tên:** `bank-qr-deposit.png`
3. **Copy vào:** `client/public/deposit/bank-qr-deposit.png`

```powershell
# Đường dẫn đầy đủ:
c:\Users\tranc\Desktop\WEB LÔ TÔ BẢN GỐC - Copy\client\public\deposit\bank-qr-deposit.png
```

### Bước 2: Khởi động lại Server

```powershell
cd server
npm run dev
```

**Kiểm tra log:**
```
✅ PrismaClient initializing...
✅ Server listening on port 9001
✅ READY
```

### Bước 3: Khởi động Client (nếu chưa chạy)

```powershell
cd client
npm run dev
```

**Truy cập:** http://localhost:5174

---

## 🧪 HƯỚNG DẪN TEST

### Test Case 1: Vào phòng với 0 điểm

1. Tạo phòng Bầu Cua mới
2. Kiểm tra Host: **0 điểm** (không còn 6)
3. Người chơi join → Kiểm tra: **0 điểm**

**✅ PASS:** Tất cả người vào phòng có 0 điểm

### Test Case 2: Host cộng điểm thủ công

1. Host click nút **"💰 +"** ở người chơi A
2. Nhập số điểm: `10`
3. Click ✓ (xác nhận)
4. Kiểm tra:
   - Người chơi A: Điểm tăng từ 0 → 10
   - Chat: "🎁 Host đã cộng 10 điểm cho [tên]..."
   - Tất cả client thấy cập nhật realtime

**✅ PASS:** Điểm cập nhật đúng, realtime

### Test Case 3: Người chơi xem hướng dẫn nạp điểm

1. Người chơi (không phải host) bấm **"💰 NẠP ĐIỂM"**
2. Modal mở ra hiển thị:
   - ✅ QR code ngân hàng
   - ✅ Quy đổi: "1 điểm = 1,000đ"
   - ✅ Hướng dẫn 5 bước
   - ✅ Nội dung CK: `[username]`
   - ✅ Cảnh báo: Ghi đúng nội dung CK

**✅ PASS:** Modal hiển thị đầy đủ thông tin

### Test Case 4: Tổng kết điểm

1. Host cộng điểm cho nhiều người:
   - Player A: +100 điểm
   - Player B: +50 điểm
   - Player C: 0 điểm
2. Chơi vài ván (có người thắng/thua)
3. Host bấm **"📊 Tổng kết điểm"**
4. Kiểm tra:
   - ✅ Emit event `bc:room_ended`
   - ✅ Hiển thị settlements (tổng điểm từng người)
   - ✅ Sau khi xác nhận: Tất cả về 0 điểm
   - ✅ Chat: "🏁 Tổng kết hoàn tất! Điểm đã reset về 0"

**✅ PASS:** Tổng kết đúng, reset về 0

### Test Case 5: Nhật ký thao tác

1. Mở DevTools Console
2. Host cộng điểm
3. Kiểm tra server logs:
```
[BC] Host admin added 10 points to player123. New balance: 10
[AUDIT] ADD_POINTS: {
  userId: "host123",
  targetUserId: "player123",
  amount: 10,
  newBalance: 10
}
```
4. Host bấm "Tổng kết điểm"
5. Kiểm tra logs:
```
[BC] Room ABC123 ended. Settlements:
  - player123: 10 points (gets 10 điểm from host)
[AUDIT] END_ROOM: { settlements: [...] }
```

**✅ PASS:** Nhật ký đầy đủ, đúng format

### Test Case 6: Phân quyền

**Host:**
- ✅ Thấy nút "💰 +" ở từng người chơi
- ✅ Thấy nút "Tổng kết điểm"
- ✅ Bấm cộng điểm → Thành công

**Người chơi thường:**
- ✅ KHÔNG thấy nút "💰 +" của người khác
- ✅ Chỉ thấy nút "💰 NẠP ĐIỂM" (cho mình)
- ✅ Nếu emit `bc:add_points` qua DevTools → Server reject

**✅ PASS:** Phân quyền chính xác

---

## 📊 LUỒNG HOẠT ĐỘNG

### Luồng 1: Người chơi nạp điểm

```mermaid
graph TD
    A[Người chơi vào phòng] --> B[Điểm = 0]
    B --> C[Bấm 'NẠP ĐIỂM']
    C --> D[Modal QR hiện ra]
    D --> E[Người chơi scan QR]
    E --> F[Chuyển khoản + ghi username]
    F --> G[Host nhận tiền qua app ngân hàng]
    G --> H[Host kiểm tra nội dung CK]
    H --> I[Host bấm '💰 +' và nhập số điểm]
    I --> J[Điểm cập nhật realtime]
```

### Luồng 2: Tổng kết điểm

```mermaid
graph TD
    A[Host bấm 'Tổng kết điểm'] --> B[Server tính settlements]
    B --> C[Emit bc:room_ended]
    C --> D[Client hiển thị bảng điểm]
    D --> E[Host xác nhận đã thanh toán]
    E --> F[Server reset tất cả về 0]
    F --> G[Broadcast room state mới]
    G --> H[Tất cả client thấy điểm = 0]
```

---

## 🐛 TROUBLESHOOTING

### Vấn đề 1: QR không hiển thị

**Nguyên nhân:** File ảnh chưa đúng vị trí

**Giải pháp:**
```powershell
# Kiểm tra file tồn tại
Test-Path "client\public\deposit\bank-qr-deposit.png"
# Phải trả về: True

# Nếu False, copy lại ảnh vào đúng folder
```

### Vấn đề 2: Nút cộng điểm không xuất hiện

**Nguyên nhân:** Chưa phải host

**Kiểm tra:**
```javascript
// DevTools Console
console.log(room.hostUserId); // ID của host
console.log(auth.user.id);     // ID của bạn
// Phải giống nhau
```

### Vấn đề 3: Cộng điểm không realtime

**Nguyên nhân:** Socket chưa kết nối

**Kiểm tra:**
```javascript
// DevTools Console  
console.log(socket.connected); // Phải là true
```

**Giải pháp:** Refresh trang, check server logs

### Vấn đề 4: Reset điểm không hoạt động

**Nguyên nhân:** Sửa code chưa restart server

**Giải pháp:**
```powershell
# Stop server (Ctrl+C)
cd server
npm run dev
```

---

## 📝 API REFERENCE

### Socket Events

#### `bc:add_points` (Client → Server)

**Payload:**
```typescript
{
    targetUserId: string;  // ID người nhận điểm
    amount: number;        // Số điểm (1-1000)
}
```

**Response:** 
- Success: `bc:room_state` (với điểm cập nhật)
- Error: `bc:action_error`

**Phân quyền:** Chỉ host

#### `bc:room_ended` (Server → Client)

**Payload:**
```typescript
{
    message: string;
    settlements: Array<{
        playerId: string;
        username: string;
        displayName: string;
        avatar: string;
        totalPoints: number;  // Điểm cuối - điểm đầu
    }>;
    hostId: string;
    totalRounds: number;
}
```

**Trigger:** Host bấm "Tổng kết điểm"

---

## 🔒 BẢO MẬT & PHÂN QUYỀN

### Backend Guards

```typescript
// Kiểm tra host trước khi cộng điểm
if (room.hostUserId !== userId) {
    return emitError("bc:add_points", "not_host", "...");
}
```

### Frontend Guards

```tsx
{/* Nút chỉ hiện cho host */}
{isHost && !player.isHost && (
    <button onClick={() => addPoints(player.id, amount)}>
        💰 +
    </button>
)}
```

### Audit Log

Mọi thao tác được ghi log:

```typescript
auditLog({
    roomId,
    roomCode,
    userId,
    username,
    action: "ADD_POINTS",
    payload: {
        targetUserId,
        targetUsername,
        amount,
        newBalance,
    },
});
```

---

## 📞 HỖ TRỢ

**Vấn đề kỹ thuật:** Check console logs (Browser DevTools + Server Terminal)

**Báo lỗi:** Gửi kèm:
- Screenshot lỗi
- Console logs (F12 → Console tab)
- Server logs (terminal output)
- Các bước để tái hiện lỗi

---

## ✅ CHECKLIST NGHIỆM THU

- [ ] Vào phòng: Người chơi có **0 điểm** (không còn +6)
- [ ] Bảng điểm hiển thị **realtime** cho tất cả người
- [ ] Host thấy nút **"💰 +"** ở từng người chơi
- [ ] Host cộng điểm → Cập nhật **ngay lập tức**
- [ ] Người chơi bấm **"NẠP ĐIỂM"** → Modal QR xuất hiện
- [ ] Modal hiển thị đúng: **QR + 1đ=1000đ + nội dung CK**
- [ ] Nút **"Tổng kết điểm"** thay vì "Kết thúc phòng"
- [ ] Bấm "Tổng kết": Hiển thị bảng điểm → **Reset về 0**
- [ ] Console log: Thấy **auditLog ADD_POINTS & END_ROOM**
- [ ] Người chơi thường **KHÔNG** thấy nút cộng điểm của người khác

---

**Hoàn tất:** 2026-02-06  
**Version:** 1.0.0

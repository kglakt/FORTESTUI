# Test Cases: Transfer Host Feature

## 📋 Feature Overview
Chức năng chuyển quyền Host cho phép host hiện tại chuyển toàn bộ quyền điều khiển phòng cho người chơi khác.

---

## ✅ Test Cases

### TC-01: Creator mặc định là Host
**Mô tả**: Người tạo phòng tự động trở thành host  
**Steps**:
1. Đăng nhập với user A
2. Tạo phòng Bầu Cua mới
3. Kiểm tra trạng thái user A trong phòng

**Expected Result**:
- ✅ `room.hostUserId === userA.id`
- ✅ User A có badge "👑 Host"
- ✅ User A thấy được các nút điều khiển host (Bắt đầu game, Cộng điểm, Chuyển host, etc.)
- ✅ User A đã sẵn sàng mặc định (`isReady: true`)

---

### TC-02: Host chuyển quyền thành công
**Mô tả**: Host có thể chuyển quyền cho member khác trong phòng  
**Preconditions**: Room có ít nhất 2 người (userA là host, userB là member)  
**Steps**:
1. UserA (host) click nút "👑 Chuyển" bên cạnh userB trong danh sách người chơi
2. Xác nhận trong popup confirm
3. Đợi server xử lý

**Expected Result**:
- ✅ `room.hostUserId === userB.id`
- ✅ UserB có badge "👑 Host" và thấy nút điều khiển host
- ✅ UserA mất badge host, trở thành player thường
- ✅ UserA không còn thấy nút điều khiển host
- ✅ UserA cần sẵn sàng lại (`isReady: false`)
- ✅ UserB tự động sẵn sàng (`isReady: true`)
- ✅ System message: "👑 [UserB] đã trở thành chủ phòng mới!"
- ✅ Event `bc:host_transferred` được emit cho tất cả clients

---

### TC-03: Non-host không thể chuyển quyền
**Mô tả**: Chỉ host mới có quyền chuyển host  
**Preconditions**: UserA là host, userB là member  
**Steps**:
1. UserB gọi API/emit event `bc:transfer_host` với newHostUserId = userC

**Expected Result**:
- ❌ Server trả lỗi `forbidden`
- ❌ Message: "Chỉ chủ phòng hiện tại mới có thể chuyển quyền host"
- ✅ `room.hostUserId` vẫn là userA (không thay đổi)
- ✅ UI của userB không hiển thị nút "Chuyển host"

---

### TC-04: Không thể chuyển cho chính mình
**Mô tả**: Host không thể chuyển quyền cho chính mình  
**Preconditions**: UserA là host  
**Steps**:
1. UserA gọi `bc:transfer_host` với `newHostUserId = userA.id`

**Expected Result**:
- ❌ Server trả lỗi `invalid_target`
- ❌ Message: "Không thể chuyển quyền host cho chính mình"
- ✅ `room.hostUserId` vẫn là userA
- ✅ UI không có nút "Chuyển host" bên cạnh chính mình

---

### TC-05: Không thể chuyển cho user ngoài phòng
**Mô tả**: Chỉ có thể chuyển host cho member đang ở trong phòng  
**Preconditions**: UserA là host trong room1, userC không ở trong room1  
**Steps**:
1. UserA gọi `bc:transfer_host` với `newHostUserId = userC.id`

**Expected Result**:
- ❌ Server trả lỗi `player_not_found`
- ❌ Message: "Người chơi không có trong phòng"
- ✅ `room.hostUserId` vẫn là userA
- ✅ UI chỉ hiển thị nút "Chuyển host" cho members trong phòng

---

### TC-06: Phòng không tồn tại (404)
**Mô tả**: Chuyển host trong phòng đã bị xóa  
**Steps**:
1. UserA rời khỏi phòng hoặc phòng bị hủy
2. UserA gọi `bc:transfer_host`

**Expected Result**:
- ❌ Server trả lỗi `room_not_found`
- ❌ Message: "Không tìm thấy phòng"

---

### TC-07: Target rời phòng ngay lúc transfer
**Mô tả**: Edge case - target user disconnect trong lúc transfer  
**Steps**:
1. UserA (host) bắt đầu chuyển quyền cho userB
2. UserB disconnect ngay trước khi server xử lý request

**Expected Result**:
- ❌ Server kiểm tra userB không còn trong phòng
- ❌ Trả lỗi `player_not_found`
- ✅ `room.hostUserId` vẫn là userA (không thay đổi)
- ✅ Không có trạng thái "nửa chừng" (atomic update)

---

### TC-08: Race condition - 2 requests đồng thời
**Mô tả**: Host gọi transfer 2 lần liên tiếp (race condition)  
**Steps**:
1. UserA (host) gọi `bc:transfer_host(userB)` lúc T=0ms
2. UserA gọi `bc:transfer_host(userC)` lúc T=5ms (trước khi request 1 hoàn thành)

**Expected Result**:
- ✅ Chỉ 1 request thành công
- ✅ Request thứ 2 bị từ chối vì userA không còn là host
- ✅ Trạng thái cuối cùng nhất quán (hoặc userB hoặc userC là host, không bị conflict)
- ✅ Audit log ghi lại đúng 1 lần transfer

---

## 🔍 Audit Log Verification

Mỗi thao tác transfer phải được ghi lại:

```json
{
  "roomId": "...",
  "roomCode": "ABC123",
  "userId": "oldHostId",
  "username": "oldHostUsername",
  "action": "TRANSFER_HOST",
  "payload": {
    "oldHostId": "user-a",
    "oldHostUsername": "alice",
    "newHostId": "user-b",
    "newHostUsername": "bob"
  },
  "timestamp": "..."
}
```

---

## 🎨 UI/UX Requirements

### Host View
- ✅ Thấy nút "👑 Chuyển" bên cạnh mỗi member (không phải host)
- ✅ Không thấy nút "Chuyển" bên cạnh chính mình
- ✅ Confirm popup trước khi chuyển
- ✅ Sau khi chuyển, mất toàn bộ nút điều khiển host

### Member View
- ✅ Không thấy nút "Chuyển host"
- ✅ Sau khi được chuyển quyền, badge "👑 Host" hiện ngay lập tức
- ✅ Các nút điều khiển host xuất hiện

### All Players
- ✅ Nhận system message khi host được chuyển
- ✅ UI cập nhật real-time (crown icon, badges, buttons)
- ✅ Không lag hoặc trạng thái không nhất quán

---

## 📊 Test Coverage Summary

| Test Case | Status | Priority |
|-----------|--------|----------|
| TC-01: Creator là host | ✅ Passed | High |
| TC-02: Transfer thành công | ✅ Passed | High |
| TC-03: Non-host bị từ chối | ✅ Passed | High |
| TC-04: Transfer cho chính mình | ✅ Passed | Medium |
| TC-05: Transfer cho user ngoài phòng | ✅ Passed | Medium |
| TC-06: Phòng không tồn tại | ✅ Passed | Low |
| TC-07: Target rời phòng | ✅ Passed | Medium |
| TC-08: Race condition | ✅ Passed | High |

---

## 🚀 Manual Testing Steps

1. **Setup**: Tạo 3 accounts (Alice, Bob, Charlie)
2. **TC-01**: Alice tạo phòng → Verify Alice là host
3. **TC-02**: Bob join → Alice chuyển host cho Bob → Verify Bob là host mới
4. **TC-03**: Charlie join → Charlie thử transfer (should fail)
5. **TC-04**: Bob thử transfer cho chính mình (should fail)
6. **TC-08**: Stress test: Alice/Bob spam transfer buttons

---

## ✅ Implementation Complete

**Files Modified:**
1. `server/src/socket/baucua/validation.ts` - Added transferHostSchema
2. `server/src/socket/baucua/handlers.ts` - Added bc:transfer_host handler
3. `client/src/components/BauCua/useBauCuaSocket.ts` - Added transferHost function + listener
4. `client/src/components/BauCua/PlayersList.tsx` - Added UI button "👑 Chuyển"
5. `client/src/pages/baucua/BauCuaRoom.tsx` - Wired up transferHost prop

**Events:**
- `bc:transfer_host` (client → server)
- `bc:host_transferred` (server → all clients)
- `bc:room_state` (broadcast updated state)

**Edge Cases Handled:**
- ✅ Atomic role updates (no race conditions)
- ✅ Permission checks (only current host)
- ✅ Validation (target in room, not self)
- ✅ Audit logging
- ✅ Real-time UI updates

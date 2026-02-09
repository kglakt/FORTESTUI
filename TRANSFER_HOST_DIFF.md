# 🔄 TRANSFER HOST - CODE CHANGES DIFF

## File 1: `server/src/socket/baucua/validation.ts`

```diff
export const addPointsSchema = z.object({
    targetUserId: z.string().min(1),
    amount: z.number().int().min(1).max(1000),
});

+ export const transferHostSchema = z.object({
+     newHostUserId: z.string().min(1),
+ });

// Rate limiting config
```

---

## File 2: `server/src/socket/baucua/handlers.ts`

### Import Section
```diff
import {
    createBauCuaRoomSchema,
    joinBauCuaRoomSchema,
    setReadySchema,
    placeBetSchema,
    updateLidSchema,
    sendChatSchema,
    addPointsSchema,
+   transferHostSchema,
    BAUCUA_RATE_LIMITS,
} from "./validation.js";
```

### Handler Addition (after bc:add_points handler)
```diff
        console.log(`[BC] Host ${username} added ${amount} points to ${targetPlayer.username}. New balance: ${targetPlayer.points}`);
    });

+   // ===== HOST: TRANSFER HOST =====
+   socket.on("bc:transfer_host", async (payload: unknown) => {
+       const parsed = transferHostSchema.safeParse(payload);
+       if (!parsed.success) {
+           return emitError("bc:transfer_host", "invalid_input", "Dữ liệu không hợp lệ");
+       }
+
+       const roomId = socket.data.bcRoomId;
+       if (!roomId) {
+           return emitError("bc:transfer_host", "not_in_room", "Bạn không ở trong phòng");
+       }
+
+       const room = bauCuaRooms.get(roomId);
+       if (!room) {
+           return emitError("bc:transfer_host", "room_not_found", "Không tìm thấy phòng");
+       }
+
+       // Check if caller is current host
+       if (room.hostUserId !== userId) {
+           return emitError("bc:transfer_host", "forbidden", "Chỉ chủ phòng hiện tại mới có thể chuyển quyền host");
+       }
+
+       const { newHostUserId } = parsed.data;
+
+       // Check if trying to transfer to self
+       if (newHostUserId === userId) {
+           return emitError("bc:transfer_host", "invalid_target", "Không thể chuyển quyền host cho chính mình");
+       }
+
+       // Check if new host is in the room
+       const newHostPlayer = room.players.get(newHostUserId);
+       if (!newHostPlayer) {
+           return emitError("bc:transfer_host", "player_not_found", "Người chơi không có trong phòng");
+       }
+
+       // Get current host player
+       const currentHostPlayer = room.players.get(userId);
+       if (!currentHostPlayer) {
+           return emitError("bc:transfer_host", "invalid_state", "Trạng thái phòng không hợp lệ");
+       }
+
+       // Atomic update: transfer host role
+       const oldHostId = userId;
+       const oldHostUsername = username;
+
+       // Update room hostUserId
+       room.hostUserId = newHostUserId;
+
+       // Update player roles
+       currentHostPlayer.isHost = false;
+       currentHostPlayer.isReady = false; // Old host needs to ready again
+       newHostPlayer.isHost = true;
+       newHostPlayer.isReady = true; // New host is auto-ready
+
+       // Audit log
+       auditLog({
+           roomId,
+           roomCode: room.code,
+           userId: oldHostId,
+           username: oldHostUsername,
+           action: "TRANSFER_HOST",
+           payload: {
+               oldHostId,
+               oldHostUsername,
+               newHostId: newHostUserId,
+               newHostUsername: newHostPlayer.username,
+           },
+       });
+
+       // System message
+       addSystemMessage(
+           room,
+           `👑 ${newHostPlayer.displayName || newHostPlayer.username} đã trở thành chủ phòng mới!`
+       );
+
+       // Emit host_transferred event to all clients in the room
+       io.to(`bc:room:${roomId}`).emit("bc:host_transferred", {
+           oldHostId,
+           newHostId: newHostUserId,
+           newHostUsername: newHostPlayer.username,
+           newHostDisplayName: newHostPlayer.displayName,
+       });
+
+       // Broadcast updated room state
+       broadcastRoomState(io, room);
+
+       console.log(
+           `[BC] Host transferred in room ${room.code}: ${oldHostUsername} -> ${newHostPlayer.username}`
+       );
+   });

    // ===== DISCONNECT =====
```

---

## File 3: `client/src/components/BauCua/useBauCuaSocket.ts`

### Interface Update
```diff
interface UseBauCuaSocketReturn {
    socket: Socket | null;
    isConnected: boolean;
    roomState: BauCuaRoomState | null;
    error: string | null;
    finalSettlements: BauCuaFinalSettlement[] | null;

    // Actions
    createRoom: (roomName: string) => void;
    joinRoom: (roomCode: string) => void;
    leaveRoom: () => void;
    setReady: (ready: boolean) => void;
    placeBet: (face: BauCuaFace, amount: number) => void;
    startGame: () => void;
    lockBets: () => void;
    shake: () => void;
    updateLid: (progress: number) => void;
    reveal: () => void;
    newRound: () => void;
    cancelRoom: () => void;
    endRoom: () => void;
    sendChat: (message: string) => void;
    rejoin: (roomCode: string) => void;
    clearSettlements: () => void;
    addPoints: (targetUserId: string, amount: number) => void;
+   transferHost: (newHostUserId: string) => void;
}
```

### Event Listener Addition (in useEffect)
```diff
                s.on("bc:room_ended", (data: {
                    message: string;
                    settlements: BauCuaFinalSettlement[];
                    totalRounds: number;
                }) => {
                    console.log("[BC] Room ended:", data);
                    if (!cleanup) {
                        setFinalSettlements(data.settlements);
                        setRoomState(null);
                    }
                });

+               s.on("bc:host_transferred", (data: {
+                   oldHostId: string;
+                   newHostId: string;
+                   newHostUsername: string;
+                   newHostDisplayName: string | null;
+               }) => {
+                   console.log("[BC] Host transferred:", data);
+                   // Room state will be updated via bc:room_state broadcast
+               });

            } catch (e) {
```

### Cleanup Addition
```diff
        return () => {
            cleanup = true;
            if (socketRef.current) {
                socketRef.current.off("bc:room_state");
                socketRef.current.off("bc:room_created");
                socketRef.current.off("bc:action_error");
                socketRef.current.off("bc:phase_change");
                socketRef.current.off("bc:bet_placed");
                socketRef.current.off("bc:shake_start");
                socketRef.current.off("bc:lid_progress");
                socketRef.current.off("bc:reveal");
                socketRef.current.off("bc:suspense_peak");
                socketRef.current.off("bc:chat_message");
                socketRef.current.off("bc:room_cancelled");
                socketRef.current.off("bc:room_ended");
+               socketRef.current.off("bc:host_transferred");
            }
        };
```

### Function Addition
```diff
    const addPoints = useCallback((targetUserId: string, amount: number) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:add_points", { targetUserId, amount });
        }
    }, []);

+   const transferHost = useCallback((newHostUserId: string) => {
+       if (socketRef.current) {
+           socketRef.current.emit("bc:transfer_host", { newHostUserId });
+       }
+   }, []);

    return {
```

### Return Statement
```diff
    return {
        socket,
        isConnected,
        roomState,
        error,
        finalSettlements,
        createRoom,
        joinRoom,
        leaveRoom,
        setReady,
        placeBet,
        startGame,
        lockBets,
        shake,
        updateLid,
        reveal,
        addPoints,
        newRound,
        cancelRoom,
        endRoom,
        sendChat,
        rejoin,
        clearSettlements,
+       transferHost,
    };
```

---

## File 4: `client/src/components/BauCua/PlayersList.tsx`

### Props Interface
```diff
interface PlayersListProps {
    players: BauCuaPlayerView[];
    currentUserId?: string;
    isHost: boolean;
    onSetReady?: (ready: boolean) => void;
    myReady?: boolean;
    phase?: BauCuaPhase;
    onAddPoints?: (targetUserId: string, amount: number) => void;
+   onTransferHost?: (newHostUserId: string) => void;
}
```

### Function Parameters
```diff
export function PlayersList({
    players,
    currentUserId,
    isHost,
    onSetReady,
    myReady = false,
    phase = "WAITING",
    onAddPoints,
+   onTransferHost,
}: PlayersListProps) {
```

### UI Button Addition (in player list rendering)
```diff
                                        ) : (
-                                           <button
-                                               onClick={() => setAddingPointsFor(player.userId)}
-                                               className="px-3 py-1 text-xs bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full hover:shadow-lg transition font-bold"
-                                               title="Cộng điểm"
-                                           >
-                                               💰 +
-                                           </button>
+                                           <>
+                                               <button
+                                                   onClick={() => setAddingPointsFor(player.userId)}
+                                                   className="px-3 py-1 text-xs bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full hover:shadow-lg transition font-bold"
+                                                   title="Cộng điểm"
+                                               >
+                                                   💰 +
+                                               </button>
+                                               {/* Transfer host button */}
+                                               {onTransferHost && (
+                                                   <button
+                                                       onClick={() => {
+                                                           const confirmMsg = `Bạn có chắc muốn chuyển quyền HOST cho ${player.displayName || player.username}?\n\nSau khi chuyển, bạn sẽ mất toàn bộ quyền HOST.`;
+                                                           if (window.confirm(confirmMsg)) {
+                                                               onTransferHost(player.userId);
+                                                           }
+                                                       }}
+                                                       className="px-3 py-1 text-xs bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full hover:shadow-lg transition font-bold"
+                                                       title="Chuyển quyền host"
+                                                   >
+                                                       👑 Chuyển
+                                                   </button>
+                                               )}
+                                           </>
                                        )}
```

---

## File 5: `client/src/pages/baucua/BauCuaRoom.tsx`

### Hook Destructuring
```diff
    const {
        socket,
        isConnected,
        roomState,
        error,
        joinRoom,
        leaveRoom,
        setReady,
        placeBet,
        startGame,
        lockBets,
        shake,
        updateLid,
        reveal,
        newRound,
        cancelRoom,
        endRoom,
        finalSettlements,
        clearSettlements,
        sendChat,
        rejoin,
        addPoints,
+       transferHost,
    } = useBauCuaSocket();
```

### PlayersList Props
```diff
                    <div className="space-y-4">
                        <PlayersList
                            players={players}
                            currentUserId={auth?.user?.id}
                            isHost={isHost}
                            onSetReady={setReady}
                            myReady={myReady}
                            phase={phase}
                            onAddPoints={addPoints}
+                           onTransferHost={transferHost}
                        />
```

---

## 📊 Summary

**Total Files Modified**: 5

**Lines Added**: ~160 lines
**Lines Removed**: ~5 lines
**Net Change**: +155 lines

**Breakdown**:
- Backend: 2 files, ~100 lines
- Frontend: 3 files, ~55 lines

**New Events**:
- `bc:transfer_host` (Client → Server)
- `bc:host_transferred` (Server → Clients)

**New Functions**:
- `transferHost()` (client hook)

**New UI Components**:
- "👑 Chuyển" button (for host only)

---

## ✅ Code Quality

- ✅ TypeScript strict typing
- ✅ Zod validation
- ✅ Error handling
- ✅ Audit logging
- ✅ Atomic updates
- ✅ Real-time sync
- ✅ Confirm dialog (UX)
- ✅ Accessibility (title attributes)

---

**All changes follow existing code patterns and conventions.**

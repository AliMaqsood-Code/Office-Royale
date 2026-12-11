import {
  createRoom, joinRoom, leaveRoom, updateSettings, publicRoom,
} from "../rooms/roomManager.js";

export function registerRoomHandlers(io, socket) {
  const sendError = (error) => socket.emit("room:error", { error });
  const broadcast = (room) => io.to(room.code).emit("room:updated", publicRoom(room));

  function handleLeave() {
    const res = leaveRoom(socket.id);
    if (!res.ok) return;
    socket.leave(res.code);
    socket.data.roomCode = null;
    if (!res.closed) broadcast(res.room);
  }

  socket.on("room:create", (payload) => {
    if (socket.data.roomCode) return sendError("You're already in a room.");
    const res = createRoom(socket.id, payload?.name);
    if (!res.ok) return sendError(res.error);

    socket.data.roomCode = res.room.code;
    socket.join(res.room.code);
    socket.emit("room:created", {
      playerId: res.player.id,
      token: res.player.token,
      room: publicRoom(res.room),
    });
  });

  socket.on("room:join", (payload) => {
    if (socket.data.roomCode) return sendError("You're already in a room.");
    const res = joinRoom(socket.id, payload?.code, payload?.name);
    if (!res.ok) return sendError(res.error);

    socket.data.roomCode = res.room.code;
    socket.join(res.room.code);
    socket.emit("room:joined", {
      playerId: res.player.id,
      token: res.player.token,
      room: publicRoom(res.room),
    });
    broadcast(res.room);
  });

  socket.on("room:leave", handleLeave);

  socket.on("room:updateSettings", (payload) => {
    const res = updateSettings(socket.id, payload);
    if (!res.ok) return sendError(res.error);
    broadcast(res.room);
  });

  socket.on("disconnect", handleLeave);
}
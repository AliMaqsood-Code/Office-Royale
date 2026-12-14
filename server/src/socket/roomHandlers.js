import {
  createRoom, joinRoom, leaveRoom, reconnect, updateSettings, publicRoom,
  getRoom, removeSpectator, setReady,
} from "../rooms/roomManager.js";
import {
  handleDisconnect, resumeAfterReconnect, sendSpectatorSnapshot,
} from "./gameHandlers.js";

export function registerRoomHandlers(io, socket) {
  const sendError = (error) => socket.emit("room:error", { error });
  const broadcast = (room) => io.to(room.code).emit("room:updated", publicRoom(room));

  // The room may have expired while this socket still remembers its code.
  const alreadyInRoom = () => Boolean(socket.data.roomCode && getRoom(socket.data.roomCode));

  function handleLeave() {
    const code = socket.data.roomCode;
    socket.data.roomCode = null; // always cleared, even if the room is already gone
    if (code) socket.leave(code);

    const res = leaveRoom(socket.id);
    if (!res.ok) {
      const spec = removeSpectator(socket.id);
      if (spec) broadcast(spec.room);
      return;
    }
    if (res.closed) {
      io.to(res.code).emit("room:closed", { reason: "Everyone left the room." });
      io.in(res.code).socketsLeave(res.code);
      return;
    }
    broadcast(res.room);
    if (res.room.match) handleDisconnect(io, res.room, res.player);
  }

  socket.on("room:create", (payload) => {
    if (alreadyInRoom()) return sendError("You're already in a room.");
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
    if (alreadyInRoom()) return sendError("You're already in a room.");
    const res = joinRoom(socket.id, payload?.code, payload?.name);
    if (!res.ok) return sendError(res.error);

    socket.data.roomCode = res.room.code;
    socket.join(res.room.code);

    if (res.role === "spectator") {
      socket.emit("room:spectating", {
        spectatorId: res.spectator.id,
        room: publicRoom(res.room),
      });
      broadcast(res.room);
      sendSpectatorSnapshot(socket, res.room);
      return;
    }

    socket.emit("room:joined", {
      playerId: res.player.id,
      token: res.player.token,
      room: publicRoom(res.room),
    });
    broadcast(res.room);
  });

  socket.on("room:reconnect", (payload) => {
    if (alreadyInRoom()) return sendError("You're already in a room.");
    const res = reconnect(socket.id, payload?.code, payload?.token);
    if (!res.ok) return sendError(res.error);

    // If an old connection for this player is somehow still open, drop it from the room.
    if (res.oldSocketId) io.in(res.oldSocketId).socketsLeave(res.room.code);

    socket.data.roomCode = res.room.code;
    socket.join(res.room.code);
    socket.emit("room:reconnected", {
      playerId: res.player.id,
      room: publicRoom(res.room),
    });
    broadcast(res.room);
    resumeAfterReconnect(io, socket, res.room, res.player);
  });

  socket.on("room:setReady", (payload) => {
    const res = setReady(socket.id, payload?.ready);
    if (!res.ok) return sendError(res.error);
    broadcast(res.room);
  });

  socket.on("room:rematch", () => {
    const res = rematch(socket.id);
    if (!res.ok) return sendError(res.error);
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

// After a match: everyone still connected goes back to the lobby of the same room.
export function rematch(socketId) {
  const found = findBySocket(socketId);
  if (!found) {
    return fail(findSpectator(socketId) ? "Spectators can't do that." : "You're not in a room.");
  }
  const { room, player } = found;
  if (room.phase !== "finished") return fail("The match isn't over yet.");

  // The host starts the rematch. If the host has left, any remaining player can.
  if (room.hostId !== player.id) {
    const host = room.players.find((p) => p.id === room.hostId);
    if (host?.connected) return fail("Only the host can start a rematch.");
    room.hostId = player.id;
  }

  clearTimeout(room.timer);
  clearTimeout(room.cleanupTimer);
  room.players.forEach((p) => clearTimeout(p.forfeitTimer));

  room.players = room.players.filter((p) => p.connected); // people who left are dropped
  room.players.forEach((p) => {
    p.ready = false;
  });

  room.match = null;
  room.timer = null;
  room.timerKey = null;
  room.deadline = null;
  room.timerMs = null;
  room.phase = "lobby";
  return { ok: true, room };
}
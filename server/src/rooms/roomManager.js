import { randomInt, randomUUID } from "node:crypto";
import { RULES } from "../config/gameRules.js";

// No 0/O/1/I so codes are easy to read aloud
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const NAME_MAX = 20;

const rooms = new Map(); // code -> room (in memory only)

const fail = (error) => ({ ok: false, error });

function makeCode() {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) code += CODE_CHARS[randomInt(CODE_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
  throw new Error("Could not generate a unique room code");
}

function cleanName(raw) {
  const name = String(raw ?? "").replace(/\s+/g, " ").trim();
  return name.length >= 1 && name.length <= NAME_MAX ? name : null;
}

function newPlayer(socketId, name) {
  return {
    id: randomUUID(),    // stable identity inside the room
    token: randomUUID(), // secret, used later for reconnecting
    name,
    socketId,
    connected: true,
    ready: false,
  };
}

export function createRoom(socketId, rawName) {
  const name = cleanName(rawName);
  if (!name) return fail(`Enter a name (1-${NAME_MAX} characters).`);

  const player = newPlayer(socketId, name);
  const room = {
    code: makeCode(),
    hostId: player.id,
    phase: "lobby",
    settings: {
      handSize: RULES.handSizes[Math.floor(RULES.handSizes.length / 2)],
      cardTheme: RULES.cardThemes[0],
    },
    players: [player],
    spectators: [],
    match: null,
  };
  rooms.set(room.code, room);
  return { ok: true, room, player };
}

export function joinRoom(socketId, rawCode, rawName) {
  const code = String(rawCode ?? "").trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return fail("Room not found. Check the code.");

  const name = cleanName(rawName);
  if (!name) return fail(`Enter a name (1-${NAME_MAX} characters).`);
  const taken = [...room.players, ...room.spectators].some(
    (p) => p.name.toLowerCase() === name.toLowerCase()
  );
  if (taken) return fail("That name is already taken in this room.");

  // Players while the lobby has space; spectators otherwise.
  if (room.phase === "lobby" && room.players.length < RULES.players.max) {
    const player = newPlayer(socketId, name);
    room.players.push(player);
    return { ok: true, role: "player", room, player };
  }

  if (room.spectators.length >= RULES.maxSpectators) {
    return fail("This room has too many spectators.");
  }
  const spectator = { id: randomUUID(), name, socketId };
  room.spectators.push(spectator);
  return { ok: true, role: "spectator", room, spectator };
}

export function findBySocket(socketId) {
  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.socketId === socketId);
    if (player) return { room, player };
  }
  return null;
}

export function leaveRoom(socketId) {
  const found = findBySocket(socketId);
  if (!found) return { ok: false };
  const { room, player } = found;

  // During a match the player keeps their seat, marked offline.
  if (room.phase !== "lobby") {
    player.connected = false;
    player.socketId = null;
    if (room.players.every((p) => !p.connected)) {
      scheduleCleanup(room, RULES.reconnectWindowMs);
    }
    return { ok: true, code: room.code, room, player, closed: false };
  }

  room.players = room.players.filter((p) => p.id !== player.id);
  if (room.players.length === 0) {
    clearTimeout(room.timer);
    rooms.delete(room.code);
    return { ok: true, code: room.code, closed: true };
  }
  if (room.hostId === player.id) room.hostId = room.players[0].id;
  return { ok: true, code: room.code, room, closed: false };
}

// Deletes the room after ms (e.g. everyone left, or the match is long finished).
export function scheduleCleanup(room, ms) {
  clearTimeout(room.cleanupTimer);
  room.cleanupTimer = setTimeout(() => {
    clearTimeout(room.timer);
    room.players.forEach((p) => clearTimeout(p.forfeitTimer));
    rooms.delete(room.code);
  }, ms);
}

// Same answer for "no such room" and "wrong token", so codes can't be probed.
export function reconnect(socketId, rawCode, token) {
  const code = String(rawCode ?? "").trim().toUpperCase();
  const room = rooms.get(code);
  const player =
    typeof token === "string" ? room?.players.find((p) => p.token === token) : null;
  if (!room || !player) return fail("Could not rejoin that room. It may have expired.");

  const oldSocketId = player.socketId; // set if the old tab is somehow still connected
  player.socketId = socketId;
  player.connected = true;
  if (room.phase !== "finished") clearTimeout(room.cleanupTimer);
  return { ok: true, room, player, oldSocketId };
}

export function updateSettings(socketId, patch) {
  const found = findBySocket(socketId);
  if (!found) {
    return fail(findSpectator(socketId) ? "Spectators can't change settings." : "You're not in a room.");
  }
  const { room, player } = found;

  if (room.hostId !== player.id) return fail("Only the host can change settings.");
  if (room.phase !== "lobby") return fail("The match has already started.");

  const { handSize, cardTheme } = patch ?? {};
  if (handSize === undefined && cardTheme === undefined) return fail("Nothing to change.");
  if (handSize !== undefined && !RULES.handSizes.includes(handSize)) {
    return fail(`Hand size must be one of ${RULES.handSizes.join(", ")}.`);
  }
  if (cardTheme !== undefined && !RULES.cardThemes.includes(cardTheme)) {
    return fail("Unknown card style.");
  }

  // everything is validated first, so a bad value never half-applies
  if (handSize !== undefined) room.settings.handSize = handSize;
  if (cardTheme !== undefined) room.settings.cardTheme = cardTheme;
  return { ok: true, room };
}

export function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    settings: room.settings,
    handSizes: RULES.handSizes,
    cardThemes: RULES.cardThemes,
    minPlayers: RULES.players.min,
    maxPlayers: RULES.players.max,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      ready: p.id === room.hostId || Boolean(p.ready), // the host always counts as ready
    })),
    spectators: room.spectators.map((s) => ({ id: s.id, name: s.name })),
  };
}

export const getRoom = (code) => rooms.get(code);

export function findSpectator(socketId) {
  for (const room of rooms.values()) {
    const spectator = room.spectators.find((s) => s.socketId === socketId);
    if (spectator) return { room, spectator };
  }
  return null;
}

export function removeSpectator(socketId) {
  const found = findSpectator(socketId);
  if (!found) return null;
  found.room.spectators = found.room.spectators.filter((s) => s.id !== found.spectator.id);
  return found;
}

export function setReady(socketId, ready) {
  const found = findBySocket(socketId);
  if (!found) {
    return fail(findSpectator(socketId) ? "Spectators can't do that." : "You're not in a room.");
  }
  const { room, player } = found;
  if (room.phase !== "lobby") return fail("The match has already started.");
  if (room.hostId === player.id) return fail("The host is always ready.");

  player.ready = ready === true;
  return { ok: true, room };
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
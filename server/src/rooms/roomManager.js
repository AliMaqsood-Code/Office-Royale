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
    settings: { handSize: RULES.handSizes[Math.floor(RULES.handSizes.length / 2)] },
    players: [player],
    match: null,
  };
  rooms.set(room.code, room);
  return { ok: true, room, player };
}

export function joinRoom(socketId, rawCode, rawName) {
  const code = String(rawCode ?? "").trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return fail("Room not found. Check the code.");
  if (room.phase !== "lobby") return fail("That match has already started.");
  if (room.players.length >= RULES.players.max) return fail("Room is full.");

  const name = cleanName(rawName);
  if (!name) return fail(`Enter a name (1-${NAME_MAX} characters).`);
  if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return fail("That name is already taken in this room.");
  }

  const player = newPlayer(socketId, name);
  room.players.push(player);
  return { ok: true, room, player };
}

export function findBySocket(socketId) {
  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.socketId === socketId);
    if (player) return { room, player };
  }
  return null;
}

// Lobby leave: removes the player, hands over host, deletes empty rooms.
export function leaveRoom(socketId) {
  const found = findBySocket(socketId);
  if (!found) return { ok: false };

  const { room, player } = found;
  room.players = room.players.filter((p) => p.id !== player.id);

  if (room.players.length === 0) {
    rooms.delete(room.code);
    return { ok: true, code: room.code, closed: true };
  }
  if (room.hostId === player.id) room.hostId = room.players[0].id;
  return { ok: true, code: room.code, room, closed: false };
}

export function updateSettings(socketId, patch) {
  const found = findBySocket(socketId);
  if (!found) return fail("You're not in a room.");
  const { room, player } = found;

  if (room.hostId !== player.id) return fail("Only the host can change settings.");
  if (room.phase !== "lobby") return fail("The match has already started.");

  const handSize = patch?.handSize;
  if (!RULES.handSizes.includes(handSize)) {
    return fail(`Hand size must be one of ${RULES.handSizes.join(", ")}.`);
  }
  room.settings.handSize = handSize;
  return { ok: true, room };
}

// What everyone in the room may see (never includes tokens or socket ids).
export function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    settings: room.settings,
    minPlayers: RULES.players.min,
    maxPlayers: RULES.players.max,
    players: room.players.map((p) => ({ id: p.id, name: p.name, connected: p.connected })),
  };
}
import { randomInt } from "node:crypto";
import { RULES } from "../config/gameRules.js";
import { loadCards } from "../game/deckManager.js";
import {
  createMatch, selectCharacter, performAction, replaceCharacter, autoReplace,
  timeoutTurn, runAutoTurns, forfeitPlayer, playerReturned, drainEvents,
} from "../game/gameEngine.js";
import { publicState, handView } from "../game/views.js";
import { findBySocket, findSpectator, publicRoom, scheduleCleanup } from "../rooms/roomManager.js";

const cards = loadCards();

// Start the server with TIMER_SCALE=0.1 to make every timer 10x faster (for testing).
const SCALE = Number(process.env.TIMER_SCALE ?? 1);

const roomPlayer = (room, id) => room.players.find((p) => p.id === id);

function sendHands(io, room) {
  for (const p of room.players) {
    if (p.socketId) io.to(p.socketId).emit("game:hand", handView(room.match, p.id));
  }
}

function stateView(room) {
  const timeLeftMs = room.deadline ? Math.max(0, room.deadline - Date.now()) : null;
  return { ...publicState(room.match), timeLeftMs, timeTotalMs: room.timerMs ?? null };
}

function sendState(io, room) {
  io.to(room.code).emit("game:state", stateView(room));
}

// ---- Timers ----
// One timer per room, restarted only when the phase or whose-turn-it-is changes.

function timerKey(match) {
  const s = match.state;
  if (s.phase === "selecting") return "selecting";
  if (s.phase === "turn") return `turn:${s.round}:${s.currentPlayerId}`;
  if (s.phase === "replacement") return `replacement:${s.round}:${s.currentPlayerId}`;
  return null; // finished
}

function startTimer(io, room, key, ms) {
  clearTimeout(room.timer);
  room.deadline = Date.now() + ms;
  room.timerMs = ms;
  room.timer = setTimeout(() => onTimer(io, room, key), ms);
}

function schedule(io, room) {
  const key = timerKey(room.match);
  if (key === room.timerKey) return;

  clearTimeout(room.timer);
  room.timerKey = key;
  room.timer = null;
  room.deadline = null;
  if (!key) return;

  const { phase, currentPlayerId } = room.match.state;
  let base;
  if (phase === "selecting") base = RULES.selectionTimerMs;
  else if (phase === "replacement") base = RULES.replacementTimerMs;
  else {
    const cur = roomPlayer(room, currentPlayerId);
    base = cur?.connected ? RULES.turnTimerMs : RULES.disconnectedTurnTimerMs;
  }
  startTimer(io, room, key, base * SCALE);
}

function onTimer(io, room, key) {
  const match = room.match;
  if (timerKey(match) !== key) return; // stale timer, ignore

  const { state } = match;
  if (state.phase === "selecting") {
    for (const p of Object.values(state.players)) {
      if (p.activeId === null) selectCharacter(match, p.id, match.rng.pick(p.hand).instanceId);
    }
  } else if (state.phase === "turn") {
    // An offline player's auto-turns don't count toward AFK; their own 60s window does.
    const cur = roomPlayer(room, state.currentPlayerId);
    timeoutTurn(match, { countTowardAfk: !!cur?.connected });
  } else if (state.phase === "replacement") {
    for (const id of [...state.waitingReplacement]) autoReplace(match, id);
  }
  afterChange(io, room);
}

// Offline players never make the table wait for a choice.
function autoPlayDisconnected(room) {
  const match = room.match;
  const { state } = match;
  const offline = new Set(room.players.filter((p) => !p.connected).map((p) => p.id));
  if (offline.size === 0) return;

  if (state.phase === "selecting") {
    for (const id of offline) {
      const p = state.players[id];
      if (p.activeId === null) selectCharacter(match, id, match.rng.pick(p.hand).instanceId);
    }
  }
  if (state.phase === "replacement") {
    for (const id of [...state.waitingReplacement]) {
      if (offline.has(id)) autoReplace(match, id);
    }
  }
}

// Runs after every successful change to the match.
function afterChange(io, room) {
  const match = room.match;
  autoPlayDisconnected(room);
  runAutoTurns(match); // AFK players' turns resolve instantly

  const { state } = match;
  const before = room.phase;
  room.phase =
    state.phase === "finished" ? "finished" : state.phase === "selecting" ? "selecting" : "battle";

  schedule(io, room);
  const events = drainEvents(match);
  if (events.length) io.to(room.code).emit("game:events", events); // sent before the new state
  sendHands(io, room);
  sendState(io, room);
  if (room.phase !== before) io.to(room.code).emit("room:updated", publicRoom(room));

  if (state.phase === "finished") {
    room.players.forEach((p) => clearTimeout(p.forfeitTimer));
    scheduleCleanup(room, RULES.finishedRoomExpiryMs);
    io.to(room.code).emit("game:finished", finishedPayload(match));
  }
}

function finishedPayload(match) {
  const { state } = match;
  const out = [...(state.eliminated ?? [])].reverse(); // the last player out comes first
  const ids = state.winner && state.winner !== "draw" ? [state.winner, ...out] : out;
  return {
    winner: state.winner,
    winnerName: state.players[state.winner]?.name ?? null,
    standings: ids.map((id, i) => ({ id, name: state.players[id].name, place: i + 1 })),
    log: state.log,
  };
}

// What a spectator needs when they join: public info only, never a hand.
export function sendSpectatorSnapshot(socket, room) {
  if (!room.match) return; // still in the lobby, nothing to show yet
  socket.emit("game:started", { catalog: room.match.templates });
  socket.emit("game:state", stateView(room));
  if (room.match.state.phase === "finished") {
    socket.emit("game:finished", finishedPayload(room.match));
  }
}

// ---- Disconnects and reconnects (called from roomHandlers) ----

function startForfeitTimer(io, room, player) {
  clearTimeout(player.forfeitTimer);
  player.forfeitTimer = setTimeout(() => {
    if (player.connected || !room.match || room.match.state.phase === "finished") return;
    forfeitPlayer(room.match, player.id);
    afterChange(io, room);
  }, RULES.reconnectWindowMs * SCALE);
}

export function handleDisconnect(io, room, player) {
  if (!room.match || room.phase === "finished") return;
  startForfeitTimer(io, room, player);

  // If it's their turn right now, don't make everyone wait out the full timer.
  const { state } = room.match;
  if (state.phase === "turn" && state.currentPlayerId === player.id) {
    const short = RULES.disconnectedTurnTimerMs * SCALE;
    if (room.deadline && room.deadline - Date.now() > short) {
      startTimer(io, room, room.timerKey, short);
    }
  }
  afterChange(io, room);
}

export function resumeAfterReconnect(io, socket, room, player) {
  clearTimeout(player.forfeitTimer);
  if (!room.match) return;
  playerReturned(room.match, player.id);

  const { state } = room.match;
  if (state.phase === "turn" && state.currentPlayerId === player.id) {
    room.timerKey = null; // fresh full timer for the turn in progress
    schedule(io, room);
  }

  socket.emit("game:started", { catalog: room.match.templates });
  socket.emit("game:hand", handView(room.match, player.id));
  sendState(io, room);
  if (state.phase === "finished") socket.emit("game:finished", finishedPayload(room.match));
}

// ---- Player events ----

export function registerGameHandlers(io, socket) {
  // Returns null on purpose: handlers bail out with `return sendError(...)`, and
  // inMatch() needs a falsy result (socket.emit returns true, which was the bug).
  const sendError = (error) => {
    socket.emit("room:error", { error });
    return null;
  };
  const notInRoom = () =>
    sendError(findSpectator(socket.id) ? "Spectators can't do that." : "You're not in a room.");

  // Returns { room, player } only if this socket is in a room with a match.
  function inMatch() {
    const found = findBySocket(socket.id);
    if (!found) return notInRoom();
    if (!found.room.match) return sendError("No match in progress.");
    return found;
  }

  socket.on("game:start", () => {
    const found = findBySocket(socket.id);
    if (!found) return notInRoom();
    const { room, player } = found;

    if (room.hostId !== player.id) return sendError("Only the host can start the match.");
    if (room.phase !== "lobby") return sendError("The match has already started.");
    if (room.players.length < RULES.players.min) {
      return sendError(`Need at least ${RULES.players.min} players.`);
    }

    const notReady = room.players.filter((p) => p.id !== room.hostId && !p.ready);
    if (notReady.length > 0) {
      return sendError(`Waiting for ${notReady.map((p) => p.name).join(", ")} to get ready.`);
    }

    room.match = createMatch({
      cards,
      players: room.players.map((p) => ({ id: p.id, name: p.name })),
      handSize: room.settings.handSize,
      seed: randomInt(2 ** 31),
    });
    room.phase = "selecting";
    room.timerKey = null;
    room.timer = null;
    room.deadline = null;

    io.to(room.code).emit("room:updated", publicRoom(room));
    io.to(room.code).emit("game:started", { catalog: room.match.templates });
    schedule(io, room);
    sendHands(io, room);
    sendState(io, room);
  });

  socket.on("game:selectCharacter", (payload) => {
    const found = inMatch();
    if (!found) return;
    const res = selectCharacter(found.room.match, found.player.id, payload?.instanceId);
    if (!res.ok) return sendError(res.error);
    afterChange(io, found.room);
  });

  socket.on("game:action", (payload) => {
    const found = inMatch();
    if (!found) return;

    // Only pass along the fields we expect, with the right types.
    const action = {
      type: String(payload?.type ?? ""),
      target: typeof payload?.target === "string" ? payload.target : undefined,
      ability: Number.isInteger(payload?.ability) ? payload.ability : undefined,
      instanceId: typeof payload?.instanceId === "string" ? payload.instanceId : undefined,
    };

    const res = performAction(found.room.match, found.player.id, action);
    if (!res.ok) return sendError(res.error);
    afterChange(io, found.room);
  });

  socket.on("game:replaceCharacter", (payload) => {
    const found = inMatch();
    if (!found) return;
    const res = replaceCharacter(found.room.match, found.player.id, payload?.instanceId);
    if (!res.ok) return sendError(res.error);
    afterChange(io, found.room);
  });

  // Re-sends only what this socket is allowed to see.
  socket.on("game:requestState", () => {
    const spec = findSpectator(socket.id);
    if (spec) return sendSpectatorSnapshot(socket, spec.room);

    const found = findBySocket(socket.id);
    if (!found?.room.match) return;
    socket.emit("game:hand", handView(found.room.match, found.player.id));
    sendState(io, found.room);
  });
}
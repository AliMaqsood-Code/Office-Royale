import { io } from "socket.io-client";
import {
  useGame, emptyRoomState, loadSession, saveSession, clearSession, saveName,
} from "../store/gameStore.js";
import { pushEvents, clearFx } from "../fx/fxStore.js";

// Where is the game server?
// 1. VITE_SERVER_URL if you set it (use this in production).
// 2. In GitHub Codespaces every port gets its own hostname: <name>-5173.app.github.dev
//    becomes <name>-3001.app.github.dev.
// 3. Otherwise the same host on port 3001 (normal local development).
function serverUrl() {
  if (import.meta.env.VITE_SERVER_URL) return import.meta.env.VITE_SERVER_URL;
  const { protocol, hostname } = window.location;
  if (hostname.endsWith(".app.github.dev")) {
    return `${protocol}//${hostname.replace(/-\d+\.app\.github\.dev$/, "-3001.app.github.dev")}`;
  }
  return `${protocol}//${hostname}:3001`;
}

export const SERVER_URL = serverUrl();
export const socket = io(SERVER_URL, { autoConnect: false });

const set = (patch) => useGame.setState(patch);

let initialized = false;
let rejoining = false; // true while we wait for the answer to an automatic rejoin

// Called once when the player enters a room (creating, joining or spectating).
function enteredRoom({ role, id, room, token }) {
  rejoining = false;
  const me = [...room.players, ...room.spectators].find((p) => p.id === id);
  saveSession({ code: room.code, token: token ?? null, name: me?.name ?? "" });
  set({ ...emptyRoomState, role, myId: id, room, error: null });
}

export function initSocket() {
  if (initialized) return; // React StrictMode runs things twice in development
  initialized = true;

  socket.on("connect", () => {
    set({ connected: true, connectError: null });

    // After a page refresh or a dropped connection, try to get back into the room.
    const session = loadSession();
    if (!session) return;
    rejoining = true;
    if (session.token) {
      socket.emit("room:reconnect", { code: session.code, token: session.token });
    } else {
      // Spectators have no token; they simply join again.
      socket.emit("room:join", { code: session.code, name: session.name });
    }
  });

  socket.on("disconnect", () => set({ connected: false }));
  socket.on("connect_error", (e) => set({ connected: false, connectError: e.message }));

  // ---- Rooms ----
  socket.on("room:created", (d) =>
    enteredRoom({ role: "player", id: d.playerId, room: d.room, token: d.token })
  );
  socket.on("room:joined", (d) =>
    enteredRoom({ role: "player", id: d.playerId, room: d.room, token: d.token })
  );
  socket.on("room:spectating", (d) =>
    enteredRoom({ role: "spectator", id: d.spectatorId, room: d.room })
  );
  socket.on("room:reconnected", (d) => {
    rejoining = false;
    // Keep the saved token. The server re-sends hand and match state right after this.
    set({ role: "player", myId: d.playerId, room: d.room, error: null });
  });

  socket.on("room:updated", (room) => {
    if (room.phase === "lobby") clearFx();
    set(
      room.phase === "lobby"
        ? { room, match: null, hand: null, catalog: null, result: null }
        : { room }
    );
  });

  socket.on("room:closed", (d) => {
    clearSession();
    set({ ...emptyRoomState, error: d.reason });
  });

  socket.on("room:error", ({ error }) => {
    if (rejoining) {
      // The room is gone (or we were removed): forget it and go back to the home screen.
      rejoining = false;
      clearSession();
      set({ ...emptyRoomState, error });
      return;
    }
    set({ error });
  });

  // ---- Match ----
  socket.on("game:started", ({ catalog }) => {
    clearFx();
    set({ catalog });
  });
  socket.on("game:events", (events) => pushEvents(events));
  socket.on("game:hand", (hand) => set({ hand }));
  socket.on("game:state", (match) => set({ match }));
  socket.on("game:finished", (result) => set({ result }));

  socket.connect();
}

// Everything the screens can ask the server to do.
export const actions = {
  createRoom(name) {
    saveName(name);
    socket.emit("room:create", { name });
  },
  joinRoom(code, name) {
    saveName(name);
    socket.emit("room:join", { code, name });
  },
  leaveRoom() {
    socket.emit("room:leave");
    clearSession();
    useGame.getState().resetRoom();
    clearFx();
  },
  updateSettings(patch) {
    socket.emit("room:updateSettings", patch);
  },
  startGame() {
    socket.emit("game:start");
  },
  setReady(ready) {
    socket.emit("room:setReady", { ready });
  },
  selectCharacter(instanceId) {
    socket.emit("game:selectCharacter", { instanceId });
  },
  action(a) {
    socket.emit("game:action", a);
  },
  replaceCharacter(instanceId) {
    socket.emit("game:replaceCharacter", { instanceId });
  },
  rematch() {
    socket.emit("room:rematch");
  },
};
import { create } from "zustand";

// Per-tab storage on purpose: two tabs in one browser can be two different players.
const SESSION_KEY = "office-royale:session";
// Remembered across visits so the name box is pre-filled.
const NAME_KEY = "office-royale:name";

// Storage can throw (private mode, blocked cookies), so every access is guarded.
export function loadSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}
export function saveSession(session) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {}
}
export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {}
}
export function loadName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}
export function saveName(name) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {}
}

// Everything tied to being inside a room. Reset to this when leaving.
export const emptyRoomState = {
  role: null,    // "player" | "spectator" | null
  myId: null,    // my id inside the room
  room: null,    // public lobby info: code, host, players, spectators, settings
  catalog: null, // card definitions, sent once when a match starts
  hand: null,    // MY private hand (never anyone else's)
  match: null,   // public match state
  result: null,  // final result once the match is over
};

export const useGame = create((set) => ({
  connected: false,
  connectError: null,
  error: null, // last error message to show the user
  ...emptyRoomState,

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  resetRoom: () => set({ ...emptyRoomState }),
}));
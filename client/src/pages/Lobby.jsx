import { useState } from "react";
import { useGame } from "../store/gameStore.js";
import { actions } from "../socket/socket.js";
import { CARD_SKINS } from "../lib/theme.js";

function Tag({ className, children }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold tracking-wide ${className}`}>
      {children}
    </span>
  );
}

const smallBtn =
  "rounded-lg border-2 border-[#c9a56a] bg-white px-3 py-1 text-sm font-bold text-[#6b3f12] transition hover:bg-[#fff3d6]";

export default function Lobby() {
  const room = useGame((s) => s.room);
  const myId = useGame((s) => s.myId);
  const role = useGame((s) => s.role);
  const [copied, setCopied] = useState(null);

  const isPlayer = role === "player";
  const me = room.players.find((p) => p.id === myId);
  const isHost = isPlayer && room.hostId === myId;
  const enough = room.players.length >= room.minPlayers;
  const notReady = room.players.filter((p) => !p.ready);
  const canStart = isHost && enough && notReady.length === 0;
  const openSeats = room.maxPlayers - room.players.length;
  const inviteLink = `${window.location.origin}/?room=${room.code}`;

  let startNote = `All players ready (${room.players.length}/${room.players.length})`;
  if (!enough) startNote = `Need at least ${room.minPlayers} players`;
  else if (notReady.length > 0) startNote = `Waiting for ${notReady.map((p) => p.name).join(", ")}`;

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard blocked: the code is on screen anyway
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center p-4">
      <div className="paper p-5">
        <div className="text-center">
          <div className="text-xs font-extrabold tracking-widest text-[#9a7a52]">ROOM CODE</div>
          <div className="display-font text-5xl tracking-[0.25em] text-[#6b3f12]">{room.code}</div>
          <div className="mt-2 flex justify-center gap-2">
            <button type="button" className={smallBtn} onClick={() => copy(room.code, "code")}>
              {copied === "code" ? "Copied!" : "Copy code"}
            </button>
            <button type="button" className={smallBtn} onClick={() => copy(inviteLink, "link")}>
              {copied === "link" ? "Copied!" : "Copy invite link"}
            </button>
          </div>
        </div>

        <div className="mb-2 mt-5 flex items-baseline justify-between">
          <h2 className="display-font text-lg text-[#6b3f12]">Players</h2>
          <span className="text-sm font-extrabold text-[#9a7a52]">
            {room.players.length} / {room.maxPlayers}
          </span>
        </div>

        <ol className="space-y-2">
          {room.players.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 ${
                p.id === myId ? "border-[#e08a00] bg-[#fff3d6]" : "border-[#d9bf8c] bg-[#fffdf5]"
              }`}
            >
              <span className="display-font w-5 text-lg text-[#9a7a52]">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-base font-extrabold">{p.name}</span>
              {p.id === room.hostId && <Tag className="bg-[#f6c445] text-[#5b3a05]">HOST</Tag>}
              {p.id === myId && <Tag className="bg-[#8a5a2b] text-white">YOU</Tag>}
              <Tag className={p.ready ? "bg-[#2e9e4f] text-white" : "bg-[#d9cdb0] text-[#7a6a4a]"}>
                {p.ready ? "READY" : "NOT READY"}
              </Tag>
            </li>
          ))}
          {Array.from({ length: openSeats }, (_, i) => (
            <li
              key={`open-${i}`}
              className="flex items-center gap-3 rounded-xl border-2 border-dashed border-[#d9bf8c] px-3 py-2 text-sm font-bold text-[#b99d6c]"
            >
              <span className="display-font w-5 text-lg">{room.players.length + i + 1}</span>
              Open seat
            </li>
          ))}
        </ol>
        {room.spectators.length > 0 && (
          <p className="mt-2 text-xs font-bold text-[#9a7a52]">{room.spectators.length} watching</p>
        )}

        <h2 className="display-font mb-2 mt-5 text-lg text-[#6b3f12]">Cards per hand</h2>
        <div className="flex gap-2">
          {room.handSizes.map((n) => {
            const on = room.settings.handSize === n;
            return (
              <button
                key={n}
                type="button"
                disabled={!isHost}
                onClick={() => actions.updateSettings({ handSize: n })}
                className={`display-font flex-1 rounded-xl border-[3px] py-2 text-2xl transition disabled:cursor-default ${
                  on
                    ? "border-[#1b4f99] bg-[#2f7fe0] text-white"
                    : "border-[#c9a56a] bg-[#f3e6c3] text-[#8a6a3c] enabled:hover:bg-[#fff3d6]"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
        {!isHost && (
          <p className="mt-1 text-xs font-bold text-[#9a7a52]">Only the host can change this.</p>
        )}

        <h2 className="display-font mb-2 mt-5 text-lg text-[#6b3f12]">Card style</h2>
        <div className="flex gap-2">
          {room.cardThemes.map((id) => {
            const skin = CARD_SKINS.find((s) => s.id === id);
            const on = room.settings.cardTheme === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!isHost}
                onClick={() => actions.updateSettings({ cardTheme: id })}
                className={`flex-1 rounded-xl border-[3px] px-2 py-2 text-sm font-extrabold transition disabled:cursor-default ${
                  on
                    ? "border-[#1b4f99] bg-[#2f7fe0] text-white"
                    : "border-[#c9a56a] bg-[#f3e6c3] text-[#8a6a3c] enabled:hover:bg-[#fff3d6]"
                }`}
              >
                <span
                  className="mr-1.5 inline-block h-3 w-3 rounded-sm border border-black/30 align-[-1px]"
                  style={{ background: skin?.swatch }}
                />
                {skin?.label ?? id}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-2">
          {isHost && (
            <>
              <button
                type="button"
                className="chunk"
                style={{ "--bc": "#f0a800" }}
                disabled={!canStart}
                onClick={() => actions.startGame()}
              >
                START GAME
                <small>{startNote}</small>
              </button>
            </>
          )}

          {isPlayer && !isHost && (
            <>
              <button
                type="button"
                className="chunk"
                style={{ "--bc": me?.ready ? "#7b8794" : "#2e9e4f" }}
                onClick={() => actions.setReady(!me?.ready)}
              >
                {me?.ready ? "READY!" : "I'M READY"}
                <small>{me?.ready ? "Tap to undo" : "Tell the host you're set"}</small>
              </button>
              <p className="text-center text-sm font-bold text-[#7a5a35]">
                Waiting for the host to start...
              </p>
            </>
          )}

          {!isPlayer && (
            <p className="text-center text-sm font-bold text-[#7a5a35]">
              You're watching. The match shows up here when it starts.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => actions.leaveRoom()}
          className="mt-4 block w-full text-center text-sm font-bold text-[#9a7a52] underline"
        >
          Leave room
        </button>
      </div>
    </div>
  );
}
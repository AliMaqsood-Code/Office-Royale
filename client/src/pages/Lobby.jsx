import { useState } from "react";
import { useGame } from "../store/gameStore.js";
import { actions } from "../socket/socket.js";

const small = "rounded-md bg-slate-800 px-3 py-1 text-slate-200 transition hover:bg-slate-700";

export default function Lobby() {
  const room = useGame((s) => s.room);
  const myId = useGame((s) => s.myId);
  const role = useGame((s) => s.role);
  const [copied, setCopied] = useState(null);

  const isHost = role === "player" && room.hostId === myId;
  const enough = room.players.length >= room.minPlayers;
  const inviteLink = `${window.location.origin}/?room=${room.code}`;

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard blocked: nothing to do, the code is on screen anyway
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col gap-6 p-6">
      <header className="text-center">
        <p className="text-sm text-slate-400">Room code</p>
        <div className="mt-1 font-mono text-5xl font-bold tracking-[0.3em]">{room.code}</div>
        <div className="mt-3 flex justify-center gap-2 text-sm">
          <button onClick={() => copy(room.code, "code")} className={small}>
            {copied === "code" ? "Copied!" : "Copy code"}
          </button>
          <button onClick={() => copy(inviteLink, "link")} className={small}>
            {copied === "link" ? "Copied!" : "Copy invite link"}
          </button>
        </div>
      </header>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-300">
          Players ({room.players.length}/{room.maxPlayers})
        </h2>
        <ul className="flex flex-col gap-2">
          {room.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg bg-slate-800 px-4 py-2"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${p.connected ? "bg-emerald-400" : "bg-slate-500"}`}
                />
                {p.name}
                {p.id === myId && <span className="text-xs text-slate-400">(you)</span>}
              </span>
              {p.id === room.hostId && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
                  Host
                </span>
              )}
            </li>
          ))}
        </ul>
        {room.spectators.length > 0 && (
          <p className="mt-2 text-xs text-slate-500">{room.spectators.length} watching</p>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Cards per player</h2>
        <div className="flex gap-2">
          {room.handSizes.map((n) => (
            <button
              key={n}
              disabled={!isHost}
              onClick={() => actions.updateSettings(n)}
              className={`flex-1 rounded-lg px-4 py-2 font-semibold transition disabled:cursor-default ${
                room.settings.handSize === n
                  ? "bg-indigo-600"
                  : "bg-slate-800 hover:bg-slate-700 disabled:hover:bg-slate-800"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        {!isHost && <p className="mt-1 text-xs text-slate-500">Only the host can change this.</p>}
      </section>

      {isHost ? (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => actions.startGame()}
            disabled={!enough}
            className="rounded-lg bg-emerald-600 px-4 py-3 font-semibold transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Start match
          </button>
          {!enough && (
            <p className="text-center text-xs text-slate-500">
              Waiting for at least {room.minPlayers} players...
            </p>
          )}
        </div>
      ) : (
        <p className="text-center text-sm text-slate-400">
          {role === "spectator"
            ? "You're watching. The match will appear here when it starts."
            : "Waiting for the host to start..."}
        </p>
      )}

      <button
        onClick={() => actions.leaveRoom()}
        className="text-sm text-slate-400 transition hover:text-slate-200"
      >
        Leave room
      </button>
    </div>
  );
}
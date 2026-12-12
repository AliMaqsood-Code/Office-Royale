import { useState } from "react";
import { useGame, loadName } from "../store/gameStore.js";
import { actions } from "../socket/socket.js";

const cleanCode = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

export default function Home() {
  const connected = useGame((s) => s.connected);
  const [name, setName] = useState(loadName());
  // An invite link looks like /?room=ABC123 and pre-fills the code
  const [code, setCode] = useState(() =>
    cleanCode(new URLSearchParams(window.location.search).get("room") ?? "")
  );

  const canCreate = connected && name.trim().length > 0;
  const canJoin = canCreate && code.length === 6;

  const button =
    "rounded-lg px-4 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6">
      <header className="text-center">
        <h1 className="text-4xl font-bold tracking-wide">Office Royale</h1>
        <p className="mt-2 text-slate-400">Coworker card battles. Last one standing wins.</p>
      </header>

      <label className="flex flex-col gap-1 text-sm text-slate-300">
        Your name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          autoComplete="off"
          placeholder="Enter a name"
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-base text-slate-100 outline-none focus:border-indigo-400"
        />
      </label>

      <button
        onClick={() => actions.createRoom(name.trim())}
        disabled={!canCreate}
        className={`${button} bg-indigo-600 hover:bg-indigo-500`}
      >
        Create room
      </button>

      <div className="flex items-center gap-3 text-xs uppercase text-slate-500">
        <span className="h-px flex-1 bg-slate-700" />
        or
        <span className="h-px flex-1 bg-slate-700" />
      </div>

      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && canJoin && actions.joinRoom(code, name.trim())}
          autoComplete="off"
          placeholder="ROOM CODE"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-center font-mono text-lg tracking-widest text-slate-100 outline-none focus:border-indigo-400"
        />
        <button
          onClick={() => actions.joinRoom(code, name.trim())}
          disabled={!canJoin}
          className={`${button} bg-slate-700 hover:bg-slate-600`}
        >
          Join
        </button>
      </div>

      <p className="text-center text-xs text-slate-500">
        Joining a match that has already started? You'll watch as a spectator.
      </p>
    </div>
  );
}
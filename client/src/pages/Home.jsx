import { useRef, useState } from "react";
import { useGame, loadName } from "../store/gameStore.js";
import { actions } from "../socket/socket.js";

const cleanCode = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

// Six boxes that show the code, with a transparent input on top that does the typing.
// That keeps paste, backspace and the phone keyboard working like a normal input.
function CodeInput({ value, onChange, onEnter }) {
  const ref = useRef(null);
  const [focused, setFocused] = useState(false);
  const caret = Math.min(value.length, 5);

  return (
    <div className="relative cursor-text" onClick={() => ref.current?.focus()}>
      <div className="flex justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`code-box ${focused && i === caret ? "code-box-on" : ""}`}>
            {value[i] ?? ""}
          </div>
        ))}
      </div>
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(cleanCode(e.target.value))}
        onKeyDown={(e) => e.key === "Enter" && onEnter()}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label="Room code"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
      />
    </div>
  );
}

export default function Home() {
  const connected = useGame((s) => s.connected);
  const [name, setName] = useState(loadName());
  // An invite link looks like /?room=ABC123 and pre-fills the code
  const [code, setCode] = useState(() =>
    cleanCode(new URLSearchParams(window.location.search).get("room") ?? "")
  );

  const trimmed = name.trim();
  const canCreate = connected && trimmed.length > 0;
  const canJoin = canCreate && code.length === 6;
  const join = () => canJoin && actions.joinRoom(code, trimmed);

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center p-4">
      <div className="paper p-5">
        <h1 className="logo text-5xl">
          OFFICE
          <br />
          ROYALE
        </h1>
        <p className="mt-3 text-center text-sm font-bold text-[#7a5a35]">
          Coworker card battles. Last one standing wins.
        </p>

        <label className="mt-5 block text-sm font-extrabold text-[#6b3f12]">
          Your name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoComplete="off"
            placeholder="Enter a name"
            className="field mt-1 w-full px-3 py-2.5 text-base font-bold"
          />
        </label>

        <button
          type="button"
          className="chunk mt-4"
          style={{ "--bc": "#f59e0b" }}
          disabled={!canCreate}
          onClick={() => actions.createRoom(trimmed)}
        >
          CREATE ROOM
          <small>Start as host</small>
        </button>

        <div className="my-4 flex items-center gap-3 text-xs font-extrabold text-[#9a7a52]">
          <span className="h-px flex-1 bg-[#c9a56a]" />
          OR
          <span className="h-px flex-1 bg-[#c9a56a]" />
        </div>

        <div className="mb-2 text-center text-sm font-extrabold text-[#6b3f12]">Join a room</div>
        <CodeInput value={code} onChange={setCode} onEnter={join} />

        <button
          type="button"
          className="chunk mt-4"
          style={{ "--bc": "#2e9e4f" }}
          disabled={!canJoin}
          onClick={join}
        >
          JOIN ROOM
          <small>Enter the battle room</small>
        </button>

        <p className="mt-4 text-center text-xs font-semibold text-[#9a7a52]">
          Up to 5 players per room. Joining a match that already started? You'll watch.
        </p>
      </div>
    </div>
  );
}
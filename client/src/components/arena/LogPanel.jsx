import { useEffect, useRef, useState } from "react";

// Collapsed: shows the latest event. Open: the recent battle log.
export default function LogPanel({ log }) {
  const [open, setOpen] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [log, open]);

  const last = log[log.length - 1];

  return (
    <div className="hud text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="min-w-0 truncate text-white/80">{last ? last.text : "Battle log"}</span>
        <span className="neon shrink-0 font-display text-[10px]">{open ? "HIDE" : "LOG"}</span>
      </button>
      {open && (
        <ul
          ref={listRef}
          className="max-h-48 space-y-0.5 overflow-y-auto border-t border-white/10 px-3 py-2 text-white/75"
        >
          {log.map((l, i) => (
            <li key={i}>
              <span className="text-dim">R{l.round}</span> {l.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
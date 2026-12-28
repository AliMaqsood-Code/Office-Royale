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
    <div className="tag-paper text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="min-w-0 truncate font-bold">{last ? last.text : "Battle log"}</span>
        <span className="display-font shrink-0 text-sm text-[#b45309]">{open ? "HIDE" : "LOG"}</span>
      </button>
      {open && (
        <ul
          ref={listRef}
          className="max-h-48 space-y-0.5 overflow-y-auto border-t-2 border-[#d9bf8c] px-3 py-2 font-semibold text-[#5a3a1a]"
        >
          {log.map((l, i) => (
            <li key={i}>
              <span className="text-[#9a7a52]">R{l.round}</span> {l.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
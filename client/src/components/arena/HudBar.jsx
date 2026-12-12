import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";
import ThemeToggle from "./ThemeToggle.jsx";

export default function HudBar() {
  const room = useGame((s) => s.room);
  const role = useGame((s) => s.role);
  const finished = useGame((s) => Boolean(s.result));

  function leave() {
    const warn = role === "player" && !finished;
    if (warn && !window.confirm("Leave the match? You won't be able to come back.")) return;
    actions.leaveRoom();
  }

  return (
    <header>
      <div className="hud-band" />
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2">
        <span className="font-display text-[10px] text-white/70">
          ROOM <span className="neon">{room.code}</span>
          {role === "spectator" && <span className="ml-2 text-hpmid">WATCHING</span>}
        </span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={leave}
            className="hud px-2 py-1 font-display text-[10px] hover:brightness-125"
          >
            LEAVE
          </button>
        </div>
      </div>
    </header>
  );
}
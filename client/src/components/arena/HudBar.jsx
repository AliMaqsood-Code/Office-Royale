import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";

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
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 pt-3">
      <span className="tag-paper px-2.5 py-1 text-xs font-extrabold">
        ROOM <span className="display-font tracking-widest text-[#b45309]">{room.code}</span>
        {role === "spectator" && <span className="ml-2 text-[#b45309]">WATCHING</span>}
      </span>
      <button
        type="button"
        onClick={leave}
        className="tag-paper px-3 py-1 text-xs font-extrabold transition hover:bg-[#fff0c4]"
      >
        LEAVE
      </button>
    </header>
  );
}
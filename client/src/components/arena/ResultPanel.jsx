import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";

export default function ResultPanel({ match, result }) {
  const room = useGame((s) => s.room);
  const myId = useGame((s) => s.myId);
  const role = useGame((s) => s.role);

  const isPlayer = role === "player";
  const draw = result?.winner === "draw";
  const iWon = isPlayer && result?.winner === myId;

  // The host starts a rematch. If the host has left, any remaining player can.
  const host = room.players.find((p) => p.id === room.hostId);
  const canRematch = isPlayer && (room.hostId === myId || !host?.connected);

  let title = "...";
  let sub = "";
  if (result) {
    if (draw) {
      title = "DRAW!";
      sub = "Everyone fell at once.";
    } else if (isPlayer) {
      title = iWon ? "YOU WIN!" : "YOU LOST";
      sub = iWon ? "Last one standing." : `${result.winnerName} takes the match.`;
    } else {
      title = `${result.winnerName} WINS!`;
      sub = "Last one standing.";
    }
  }
  const standings = result?.standings ?? [];

  return (
    <div className="paper mx-auto w-full max-w-md p-4 text-center">
      <div className="display-font text-4xl text-[#b45309]">{title}</div>
      <p className="text-sm font-bold text-[#7a5a35]">
        {sub} Match lasted {match.round} {match.round === 1 ? "round" : "rounds"}.
      </p>

      {standings.length > 0 && (
        <ol className="mt-3 space-y-1.5 text-left">
          {standings.map((s, i) => {
            const top = i === 0 && !draw;
            return (
              <li
                key={s.id}
                className={`flex items-center gap-3 rounded-xl border-2 px-3 py-1.5 ${
                  top ? "border-[#e08a00] bg-[#fff3d6]" : "border-[#d9bf8c] bg-[#fffdf5]"
                }`}
              >
                <span className="display-font w-5 text-lg text-[#9a7a52]">{draw ? "-" : s.place}</span>
                <span className="min-w-0 flex-1 truncate font-extrabold">
                  {s.name}
                  {s.id === myId ? " (you)" : ""}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                    top ? "bg-[#f6c445] text-[#5b3a05]" : "bg-[#d9cdb0] text-[#7a6a4a]"
                  }`}
                >
                  {top ? "WINNER" : "OUT"}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-4 space-y-2">
        {canRematch ? (
          <button
            type="button"
            className="chunk"
            style={{ "--bc": "#2e9e4f" }}
            onClick={() => actions.rematch()}
          >
            PLAY AGAIN
            <small>Back to the lobby, same room</small>
          </button>
        ) : (
          <p className="text-sm font-bold text-[#7a5a35]">
            {isPlayer ? "Waiting for the host to start a rematch..." : "The host can start a rematch."}
          </p>
        )}
        <button
          type="button"
          onClick={() => actions.leaveRoom()}
          className="block w-full text-center text-sm font-bold text-[#9a7a52] underline"
        >
          Leave room
        </button>
      </div>
    </div>
  );
}
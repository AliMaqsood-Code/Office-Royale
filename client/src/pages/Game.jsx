import { useGame } from "../store/gameStore.js";
import { actions } from "../socket/socket.js";

export default function Game() {
  const match = useGame((s) => s.match);
  const hand = useGame((s) => s.hand);
  const catalog = useGame((s) => s.catalog);
  const result = useGame((s) => s.result);
  const role = useGame((s) => s.role);

  if (!match || !catalog) {
    return <p className="p-6 text-center text-slate-400">Loading match...</p>;
  }

  const cardName = (c) => catalog[c.templateId]?.name ?? c.templateId;
  const turnPlayer = match.players.find((p) => p.id === match.currentPlayerId);
  const canPick = match.phase === "selecting" && role === "player" && hand && !hand.activeId;

  function playerStatus(p) {
    if (!p.alive) return "eliminated";
    if (match.phase === "selecting") return p.ready ? "ready" : "choosing...";
    if (p.active) return `${cardName(p.active)} ${p.active.hp}/${p.active.maxHp}`;
    return "";
  }

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col gap-5 p-6">
      <div className="rounded-lg border border-dashed border-slate-600 p-3 text-center text-sm text-slate-400">
        Placeholder screen. The real battle UI is the next step.
        {role === "spectator" && " You are spectating."}
      </div>

      <p className="text-sm text-slate-300">
        Phase: <b>{match.phase}</b> | Round {match.round} | Turn: <b>{turnPlayer?.name ?? "-"}</b>
      </p>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Players</h2>
        <ul className="flex flex-col gap-2">
          {match.players.map((p) => (
            <li
              key={p.id}
              className={`flex items-center justify-between rounded-lg bg-slate-800 px-4 py-2 ${
                p.alive ? "" : "opacity-50"
              }`}
            >
              <span>
                {p.name}
                {p.afk && <span className="ml-2 text-xs text-amber-300">AFK</span>}
              </span>
              <span className="text-sm text-slate-400">
                {playerStatus(p)} | {p.cardsLeft} cards left
              </span>
            </li>
          ))}
        </ul>
      </section>

      {role === "player" && hand && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-300">
            {canPick ? "Pick your starting character" : "Your hand"}
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {hand.cards.map((c) => (
              <li key={c.instanceId}>
                <button
                  disabled={!canPick}
                  onClick={() => actions.selectCharacter(c.instanceId)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition disabled:cursor-default ${
                    hand.activeId === c.instanceId
                      ? "border-indigo-400 bg-indigo-600/30"
                      : "border-slate-700 bg-slate-800"
                  } ${c.alive ? "" : "opacity-40"} ${canPick ? "hover:bg-slate-700" : ""}`}
                >
                  <div className="font-semibold">{cardName(c)}</div>
                  <div className="text-xs text-slate-400">
                    {c.hp}/{c.maxHp} HP
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result && (
        <div className="rounded-lg bg-emerald-600/20 p-4 text-center text-lg font-semibold text-emerald-300">
          {result.winner === "draw" ? "It's a draw!" : `${result.winnerName} wins!`}
        </div>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Battle log</h2>
        <ul className="rounded-lg bg-slate-800 p-3 font-mono text-xs text-slate-300">
          {match.log.slice(-12).map((l, i) => (
            <li key={i}>
              [R{l.round}] {l.text}
            </li>
          ))}
        </ul>
      </section>

      <button
        onClick={() => actions.leaveRoom()}
        className="text-sm text-slate-400 transition hover:text-slate-200"
      >
        Leave match
      </button>
    </div>
  );
}
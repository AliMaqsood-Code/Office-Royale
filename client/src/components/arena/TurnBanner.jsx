// The announcement above the table: whose turn it is (it flashes when it's yours).
export default function TurnBanner({ match, myId }) {
  const byId = Object.fromEntries(match.players.map((p) => [p.id, p]));
  let text = "";
  let sub = null;
  let mine = false;

  if (match.phase === "turn") {
    const cur = byId[match.currentPlayerId];
    mine = cur?.id === myId;
    text = mine ? "YOUR TURN" : `${(cur?.name ?? "?").toUpperCase()}'S TURN`;
  } else if (match.phase === "replacement") {
    mine = match.waitingReplacement.includes(myId);
    text = mine ? "PICK YOUR NEXT FIGHTER" : "NEXT FIGHTER INCOMING";
    if (!mine) {
      sub = match.waitingReplacement.map((id) => byId[id]?.name).filter(Boolean).join(", ");
    }
  } else if (match.phase === "finished") {
    text = "GAME OVER";
  }

  // A new key replays the entrance animation whenever the announcement changes.
  const key = `${match.phase}:${match.round}:${match.currentPlayerId}:${match.waitingReplacement.join(",")}`;

  return (
    <div key={key} className="banner-in mx-auto w-fit max-w-full">
      <div className="tag-paper px-5 py-1.5 text-center">
        <div className="text-[10px] font-extrabold tracking-widest text-[#9a7a52]">ROUND {match.round}</div>
        <div className={`display-font text-xl sm:text-2xl ${mine ? "turn-mine" : "text-[#4a2f14]"}`}>
          {text}
        </div>
        {sub && <div className="text-xs font-bold text-[#7a5a35]">{sub}</div>}
      </div>
    </div>
  );
}
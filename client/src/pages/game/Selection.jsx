import { useState } from "react";
import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";
import HudBar from "../../components/arena/HudBar.jsx";
import CountdownBar from "../../components/arena/CountdownBar.jsx";
import CardFull from "../../components/cards/CardFull.jsx";
import CardDetail from "../../components/cards/CardDetail.jsx";

export default function Selection() {
  const match = useGame((s) => s.match);
  const hand = useGame((s) => s.hand);
  const catalog = useGame((s) => s.catalog);
  const role = useGame((s) => s.role);
  const [detail, setDetail] = useState(null);

  const choosing = role === "player" && Boolean(hand);
  const picked = hand?.activeId ?? null;

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 pb-8">
      <HudBar />

      <div className="px-3 text-center">
        <h1 className="neon font-display text-lg sm:text-2xl">
          {choosing ? "CHOOSE YOUR FIGHTER" : "FIGHTERS ARE CHOOSING"}
        </h1>
        <p className="mt-2 text-xs text-dim">
          {!choosing
            ? "The match starts when every player has picked."
            : picked
              ? "Locked in. You can still change your pick until everyone is ready."
              : "Tap a card to pick who starts the fight."}
        </p>
      </div>

      <div className="px-3">
        <CountdownBar match={match} />
      </div>

      <div className="flex flex-wrap justify-center gap-2 px-3">
        {match.players.map((p) => (
          <span key={p.id} className={`hud px-2 py-1 text-xs ${p.ready ? "text-hp" : "text-dim"}`}>
            {p.name}: {p.ready ? "READY" : "choosing..."}
          </span>
        ))}
      </div>

      {choosing && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] justify-items-center gap-5 px-3">
          {hand.cards.map((c) => (
            <CardFull
              key={c.instanceId}
              template={catalog[c.templateId]}
              instance={c}
              selected={picked === c.instanceId}
              onClick={() => actions.selectCharacter(c.instanceId)}
              onInspect={() => setDetail(c)}
            />
          ))}
        </div>
      )}

      {detail && (
        <CardDetail
          template={catalog[detail.templateId]}
          instance={detail}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
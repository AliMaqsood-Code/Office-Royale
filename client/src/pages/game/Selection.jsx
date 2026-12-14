import { useState } from "react";
import { useGame } from "../../store/gameStore.js";
import { actions } from "../../socket/socket.js";
import { partnerAlive } from "../../lib/synergy.js";
import HudBar from "../../components/arena/HudBar.jsx";
import CountdownBar from "../../components/arena/CountdownBar.jsx";
import CardCompact from "../../components/cards/CardCompact.jsx";
import CardSelected from "../../components/cards/CardSelected.jsx";
import CardDetail from "../../components/cards/CardDetail.jsx";

export default function Selection() {
  const match = useGame((s) => s.match);
  const hand = useGame((s) => s.hand);
  const catalog = useGame((s) => s.catalog);
  const role = useGame((s) => s.role);
  const [detail, setDetail] = useState(null);

  const choosing = role === "player" && Boolean(hand);
  const picked = hand?.activeId ?? null;
  const pickedCard = hand?.cards.find((c) => c.instanceId === picked) ?? null;

  let title = "FIGHTERS ARE CHOOSING";
  if (choosing) title = picked ? "LOCKED IN" : "CHOOSE YOUR FIGHTER";

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-3 pb-6">
      <HudBar />

      <div className="px-3 text-center">
        <h1 className="title-wood text-2xl sm:text-4xl">{title}</h1>
        <p className="on-wood mt-1 hidden text-sm font-bold sm:block">
          {!choosing
            ? "The match starts when every player has picked."
            : picked
              ? "You can still change your pick until everyone is ready."
              : "Tap a card to pick who starts the fight."}
        </p>
      </div>

      <div className="px-3">
        <CountdownBar match={match} />
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 px-3">
        {match.players.map((p) => (
          <span
            key={p.id}
            className={`tag-paper px-2 py-1 text-xs font-extrabold ${
              p.ready ? "text-[#2e7d32]" : "text-[#9a7a52]"
            }`}
          >
            {p.name}: {p.ready ? "READY" : "choosing..."}
          </span>
        ))}
      </div>

      {choosing && (
        <>
          <div className="mx-auto flex w-full max-w-lg justify-center px-3 pt-2">
            {pickedCard ? (
              <CardSelected
                template={catalog[pickedCard.templateId]}
                instance={pickedCard}
                onInspect={() => setDetail(pickedCard)}
              />
            ) : (
              <div className="tag-paper grid h-36 w-full place-items-center px-4 text-center text-sm font-bold text-[#7a5a35]">
                Tap a card below to pick your fighter
              </div>
            )}
          </div>

          <div className="flex gap-3 overflow-x-auto px-4 pb-4 pt-4 sm:flex-wrap sm:justify-center sm:overflow-visible">
            {hand.cards.map((c) => (
              <CardCompact
                key={c.instanceId}
                template={catalog[c.templateId]}
                instance={c}
                selected={picked === c.instanceId}
                onClick={() => actions.selectCharacter(c.instanceId)}
                onInspect={() => setDetail(c)}
              />
            ))}
          </div>
        </>
      )}

      {detail && (
        <CardDetail
          template={catalog[detail.templateId]}
          instance={detail}
          partnerAlive={partnerAlive(catalog, hand, detail)}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
import CountdownBar from "./CountdownBar.jsx";
import CardCompact from "../cards/CardCompact.jsx";

// Shown to a player whose active fighter just fell: pick the next one before time runs out.
export default function ReplacePrompt({ match, hand, catalog, onPick, onInspect }) {
  const lost = hand.cards.find((c) => c.instanceId === hand.activeId);

  return (
    <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-black/55 p-3">
      <div className="paper w-full max-w-2xl p-4">
        <div className="text-center">
          <div className="display-font text-3xl text-[#b45309]">KNOCKED OUT!</div>
          <p className="text-sm font-bold text-[#7a5a35]">
            {lost ? `${catalog[lost.templateId].name} is down. ` : ""}Pick your next fighter.
          </p>
        </div>

        <div className="mt-3">
          <CountdownBar match={match} onPaper />
        </div>

        <div className="flex gap-3 overflow-x-auto px-3 pb-3 pt-4 sm:flex-wrap sm:justify-center sm:overflow-visible">
          {hand.cards.map((c) => (
            <CardCompact
              key={c.instanceId}
              template={catalog[c.templateId]}
              instance={c}
              onClick={() => onPick(c)}
              onInspect={() => onInspect(c)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
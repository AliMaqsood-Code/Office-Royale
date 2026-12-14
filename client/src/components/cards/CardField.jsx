import Portrait from "./Portrait.jsx";
import CostBadge from "./CostBadge.jsx";
import HpPill from "./HpPill.jsx";
import ModChips from "./ModChips.jsx";
import { pressable } from "../../lib/cardStyle.js";

function Tag({ className = "", children }) {
  return <span className={`cd-tag ${className}`}>{children}</span>;
}

// A player's active character on the table. `template` and `instance` are null while
// the pick is still hidden. owner: { name, alive, afk, defending, cardsLeft, status }
export default function CardField({
  template,
  instance,
  owner,
  cardsTotal = 0,
  isTurn = false,
  isMe = false,
  targetable = false,
  onClick,
}) {
  const out = owner.alive === false;
  const interactive = targetable && Boolean(onClick) && !out;
  const hasLive = Boolean(template && instance);
  const ring = targetable ? "target" : isTurn && !out ? "turn" : undefined;

  return (
    <div
      {...pressable(onClick, interactive)}
      data-ring={ring}
      className={`ccard w-full max-w-[13.5rem] flex-row gap-2 p-1.5 ${
        isTurn && !out ? "card-pulse" : ""
      } ${interactive ? "ccard-hover" : ""} ${out ? "opacity-50 red" : ""}`}
    >
      <div className="relative w-[34%] shrink-0 self-start">
        <div className="cd-art aspect-[4/5]">
          <Portrait template={template} />
        </div>
        {template && <CostBadge cost={template.cost} small className="absolute -left-2 -top-2 z-10" />}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex items-center gap-1">
          <span className="cd-name truncate text-sm leading-tight">{owner.name}</span>
          {isMe && <Tag className="text-accent">YOU</Tag>}
          {owner.afk && <Tag className="text-hpmid">AFK</Tag>}
        </div>

        {hasLive ? (
          <>
            <div className="cd-dim truncate text-[11px] font-bold leading-tight">
              {template.name}
              {template.form !== "Normal" ? ` (${template.form})` : ""}
            </div>
            <HpPill hp={instance.hp} maxHp={instance.maxHp} showMax small />
            {(owner.defending || instance.modifiers.length > 0) && (
              <div className="flex flex-wrap gap-1">
                {owner.defending && <Tag className="text-def">SHIELD</Tag>}
                <ModChips modifiers={instance.modifiers} />
              </div>
            )}
          </>
        ) : (
          <div className="cd-dim text-xs font-bold">{owner.status ?? "..."}</div>
        )}

        {cardsTotal > 0 && (
          <div className="flex gap-0.5" title={`${owner.cardsLeft} cards left`}>
            {Array.from({ length: cardsTotal }, (_, i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 rounded-sm"
                style={{ background: i < owner.cardsLeft ? "var(--cd-ink)" : "var(--cd-panel)" }}
              />
            ))}
          </div>
        )}
      </div>

      {out && (
        <div className="absolute inset-0 z-[5] grid place-items-center rounded-[0.8rem] bg-black/35">
          <span className="-rotate-12 text-2xl font-black text-hplow">OUT</span>
        </div>
      )}
    </div>
  );
}
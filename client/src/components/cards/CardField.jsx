import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import ModChips from "./ModChips.jsx";
import { rarityOf, pressable } from "../../lib/cardStyle.js";

function Pill({ className = "", children }) {
  return (
    <span
      className={`rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${className}`}
    >
      {children}
    </span>
  );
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
      style={{ "--rar": template ? rarityOf(template).c1 : "#8a97a8" }}
      className={`ccard aspect-[3/4] w-full max-w-[9.5rem] ${
        isTurn && !out ? "card-pulse" : ""
      } ${interactive ? "ccard-hover" : ""} ${out ? "opacity-50 grayscale" : ""}`}
    >
      <div className="cd-name truncate px-2 pt-2 text-center text-sm leading-tight">{owner.name}</div>

      <div className="cd-frame relative mx-1.5 mt-1 min-h-0 flex-1 overflow-hidden rounded-lg">
        <Portrait template={template} />
        <div className="absolute left-1 top-1 flex flex-wrap gap-1">
          {isMe && <Pill className="text-accent">YOU</Pill>}
          {owner.afk && <Pill className="text-hpmid">AFK</Pill>}
          {owner.defending && <Pill className="text-def">SHIELD</Pill>}
        </div>
        {hasLive && instance.modifiers.length > 0 && (
          <div className="absolute inset-x-1 bottom-1 flex flex-wrap gap-1">
            <ModChips modifiers={instance.modifiers} />
          </div>
        )}
      </div>

      <div className="px-1.5 pb-1.5 pt-1">
        {hasLive ? (
          <>
            <div className="cd-dim mb-1 truncate text-[11px] font-bold">
              {template.name}
              {template.form !== "Normal" ? ` (${template.form})` : ""}
            </div>
            <HpBar hp={instance.hp} maxHp={instance.maxHp} />
          </>
        ) : (
          <div className="cd-dim text-center text-xs font-bold">{owner.status ?? "..."}</div>
        )}
        {cardsTotal > 0 && (
          <div className="mt-1 flex justify-center gap-0.5" title={`${owner.cardsLeft} cards left`}>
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
        <div className="absolute inset-0 z-[5] grid place-items-center bg-black/35">
          <span className="-rotate-12 text-3xl font-black text-hplow">OUT</span>
        </div>
      )}
    </div>
  );
}
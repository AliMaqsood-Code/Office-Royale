import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import ModChips from "./ModChips.jsx";
import { rarityOf, cardVars, NEUTRAL_VARS, pressable } from "../../lib/cardStyle.js";

function Pill({ className = "", children }) {
  return (
    <span className={`rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${className}`}>
      {children}
    </span>
  );
}

// A player's active character on the battlefield.
// `template` and `instance` are null while the pick is still hidden (face-down).
// owner: { name, alive, afk, defending, cardsLeft, status }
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
  const vars = template ? cardVars(rarityOf(template)) : NEUTRAL_VARS;
  const ring = targetable ? "var(--color-atk)" : isTurn ? "var(--color-accent)" : "transparent";
  const interactive = targetable && Boolean(onClick) && !out;
  const hasLive = template && instance;

  return (
    <div
      {...pressable(onClick, interactive)}
      style={{ ...vars, "--ring": ring }}
      className={`tcard flex aspect-[3/4] w-full max-w-[9.5rem] flex-col ${
        isTurn && !out ? "turn-pulse" : ""
      } ${interactive ? "tcard-hover" : ""} ${out ? "opacity-50 grayscale" : ""}`}
    >
      <div className="flex h-7 shrink-0 items-center justify-center px-2">
        <span className="truncate text-sm font-extrabold uppercase tracking-wide">{owner.name}</span>
      </div>

      <div className="art-window min-h-0 flex-1 [--chamfer:10px]">
        <Portrait template={template} />

        <div className="absolute left-2 top-3 flex flex-wrap gap-1">
          {isMe && <Pill className="text-accent">YOU</Pill>}
          {owner.afk && <Pill className="text-hpmid">AFK</Pill>}
        </div>

        {hasLive ? (
          <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
            {(owner.defending || instance.modifiers.length > 0) && (
              <div className="flex flex-wrap gap-1">
                {owner.defending && <Pill className="text-def">SHIELD</Pill>}
                <ModChips modifiers={instance.modifiers} />
              </div>
            )}
            <HpBar hp={instance.hp} maxHp={instance.maxHp} />
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-2 text-center text-xs font-bold text-white/80">
            {owner.status ?? "..."}
          </div>
        )}

        {out && (
          <div className="absolute inset-0 grid place-items-center bg-black/40">
            <span className="-rotate-12 text-3xl font-black text-hplow">OUT</span>
          </div>
        )}
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between gap-1 px-2">
        <span className="min-w-0 truncate text-[11px] font-semibold text-white/85">
          {template
            ? `${template.name}${template.form !== "Normal" ? ` (${template.form})` : ""}`
            : "Hidden"}
        </span>
        {cardsTotal > 0 && (
          <span className="flex shrink-0 gap-0.5" title={`${owner.cardsLeft} cards left`}>
            {Array.from({ length: cardsTotal }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-sm ${i < owner.cardsLeft ? "bg-white" : "bg-black/40"}`}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}
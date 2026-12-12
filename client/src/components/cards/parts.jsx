import Icon from "./Icon.jsx";
import { STAT_META, abilityIcon } from "../../lib/cardStyle.js";

// One stat as: icon, bar, number. `max` is the value that fills the bar.
export function StatRow({ stat, value, max, display }) {
  const m = STAT_META[stat];
  const pct = Math.max(0, Math.min(100, (value / (max ?? m.max)) * 100));
  return (
    <div className="flex items-center gap-1.5" title={m.label}>
      <Icon name={m.icon} className={`h-3.5 w-3.5 shrink-0 ${m.text}`} />
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/45">
        <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="min-w-6 shrink-0 text-right text-xs font-bold tabular-nums">
        {display ?? value}
      </span>
    </div>
  );
}

// One ability as: icon, name, cooldown. Dimmed while on cooldown.
export function AbilityRow({ ability, cooldownLeft = 0 }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-lg bg-black/30 px-1.5 py-1 ${
        cooldownLeft > 0 ? "opacity-60" : ""
      }`}
    >
      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-black/40">
        <Icon name={abilityIcon(ability)} className="h-3 w-3" />
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-bold">{ability.name}</span>
      <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-white/80">
        {cooldownLeft > 0 ? (
          <>
            <Icon name="clock" className="h-3 w-3 text-hpmid" />
            <span className="text-hpmid">{cooldownLeft}</span>
          </>
        ) : ability.cooldown > 0 ? (
          `CD ${ability.cooldown}`
        ) : null}
      </span>
    </div>
  );
}
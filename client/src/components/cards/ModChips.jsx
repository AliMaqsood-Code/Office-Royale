import Icon from "./Icon.jsx";

// Small chips for active stat buffs and debuffs, e.g. "ATK 4 (2)"
export default function ModChips({ modifiers = [] }) {
  return modifiers.map((m, i) => (
    <span
      key={i}
      className={`inline-flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold leading-none ${
        m.amount > 0 ? "text-hp" : "text-hplow"
      }`}
    >
      <Icon name={m.amount > 0 ? "arrowUp" : "arrowDown"} className="h-2.5 w-2.5" />
      {m.stat.toUpperCase()} {Math.abs(m.amount)}
      {m.turnsLeft != null ? ` (${m.turnsLeft})` : ""}
    </span>
  ));
}
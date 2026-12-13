import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import Icon from "./Icon.jsx";
import { rarityOf, abilityIcon, pressable } from "../../lib/cardStyle.js";

// The small card for your hand and bench.
// size "md": hand on the selection screen. size "sm": bench during a match.
export default function CardCompact({
  template,
  instance,
  size = "md",
  selected = false,
  active = false,
  disabled = false,
  onClick,
  onInspect,
}) {
  const small = size === "sm";
  const defeated = Boolean(instance) && !instance.alive;
  const interactive = Boolean(onClick) && !disabled && !defeated && !active;
  const hp = instance?.hp ?? template.stats.hp;
  const maxHp = instance?.maxHp ?? template.stats.hp;
  const ability = template.activeAbilities[0];

  return (
    <div className="relative">
      <div
        {...pressable(onClick, interactive)}
        data-ring={selected || active ? "pick" : undefined}
        style={{ "--rar": rarityOf(template).c1 }}
        className={`ccard aspect-[3/4] ${small ? "w-24" : "w-36"} ${
          interactive ? "ccard-hover" : ""
        } ${defeated ? "opacity-60 grayscale" : ""}`}
      >
        {template.cost != null && (
          <span className={`cost-badge absolute left-1 top-2 z-10 ${small ? "cost-badge-sm" : ""}`}>
            {template.cost}
          </span>
        )}

        <div
          className={`cd-name truncate text-center leading-tight ${
            small ? "px-6 pt-2 text-[11px]" : "px-8 pt-2.5 text-sm"
          }`}
        >
          {template.name}
        </div>

        <div className="cd-frame relative mx-1.5 mt-1 min-h-0 flex-1 overflow-hidden rounded-lg">
          <Portrait template={template} />
        </div>

        {!small && (
          <div className="cd-chip mx-1.5 mt-1 flex items-center gap-1 px-1.5 py-1 text-[11px] font-extrabold">
            <Icon name={abilityIcon(ability)} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{ability.name}</span>
          </div>
        )}

        <HpBar hp={hp} maxHp={maxHp} thin={small} className="mx-1.5 mb-1.5 mt-1" />

        {defeated && (
          <div className="absolute inset-0 z-[5] grid place-items-center bg-black/35 text-3xl font-black text-hplow">
            X
          </div>
        )}
      </div>

      {/* a sibling of the card (not inside it) so a button never sits inside a button */}
      {onInspect && !small && (
        <button
          type="button"
          aria-label={`${template.name} details`}
          onClick={onInspect}
          className="cd-i"
        >
          i
        </button>
      )}
    </div>
  );
}
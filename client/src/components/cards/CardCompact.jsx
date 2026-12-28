import Portrait from "./Portrait.jsx";
import CostBadge from "./CostBadge.jsx";
import HpPill from "./HpPill.jsx";
import Icon from "./Icon.jsx";
import { abilityIcon, pressable } from "../../lib/cardStyle.js";

// The small portrait card. size "md": your hand. size "sm": the in-match bench.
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
    <div className="relative shrink-0">
      <div
        {...pressable(onClick, interactive)}
        data-ring={selected || active ? "pick" : undefined}
        className={`ccard p-1.5 ${small ? "w-[5.6rem]" : "w-[7.6rem] sm:w-36"} ${
          interactive ? "ccard-hover" : ""
        } ${defeated ? "opacity-60 grayscale" : ""}`}
      >
        <div className="relative">
          <div className="cd-art aspect-[4/5]">
            <Portrait template={template} />
            <div
              className={`cd-ribbon absolute inset-x-1 bottom-1 truncate text-center ${
                small ? "text-[10px]" : ""
              }`}
            >
              {template.name}
            </div>
            {defeated && (
              <div className="absolute inset-0 z-[5] grid place-items-center bg-black/40 text-3xl font-black text-hplow">
                X
              </div>
            )}
          </div>
          <CostBadge cost={template.cost} small className="absolute -left-2 -top-2 z-10" />
        </div>

        {!small && (
          <div className="cd-pill mt-1.5 flex items-center gap-1.5 px-1.5 py-1">
            <span className="cd-ico">
              <Icon name={abilityIcon(ability)} className="h-3 w-3" />
            </span>
            <span className="truncate text-[11px] font-extrabold">{ability.name}</span>
          </div>
        )}

        <HpPill hp={hp} maxHp={maxHp} small={small} className="mt-1.5" />
      </div>

      {/* a sibling of the card (not inside it) so a button never sits inside a button */}
      {onInspect && !small && (
        <button type="button" aria-label={`${template.name} details`} onClick={onInspect} className="cd-i">
          i
        </button>
      )}
    </div>
  );
}
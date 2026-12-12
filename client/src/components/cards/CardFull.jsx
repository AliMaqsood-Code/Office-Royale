import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import ModChips from "./ModChips.jsx";
import Icon from "./Icon.jsx";
import { StatRow, AbilityRow } from "./parts.jsx";
import { rarityOf, cardVars, FORM_ICON, pressable } from "../../lib/cardStyle.js";

// The full trading card. `instance` (live HP, cooldowns, buffs) is optional;
// without it the card shows the base definition. Full text lives in CardDetail (the "i" button).
export default function CardFull({
  template,
  instance,
  selected = false,
  disabled = false,
  onClick,
  onInspect,
}) {
  const rarity = rarityOf(template);
  const defeated = instance && !instance.alive;
  const interactive = Boolean(onClick) && !disabled && !defeated;

  return (
    <div className="relative w-full max-w-[16rem]">
      <div
        {...pressable(onClick, interactive)}
        style={{ ...cardVars(rarity), "--ring": selected ? "var(--color-accent)" : "transparent" }}
        className={`tcard flex aspect-[5/7] w-full flex-col ${interactive ? "tcard-hover" : ""} ${
          defeated ? "opacity-60 grayscale" : ""
        }`}
      >
        {/* header: HP, name, form icon */}
        <div className="flex h-10 shrink-0 items-center gap-2 px-2.5">
          <span className="flex items-center gap-0.5 rounded-md bg-black/30 px-1.5 py-0.5 text-sm font-extrabold">
            <Icon name="heart" className="h-3.5 w-3.5 text-hp" />
            {instance?.hp ?? template.stats.hp}
          </span>
          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-base font-extrabold uppercase leading-none tracking-wide">
              {template.name}
            </div>
            {template.title && (
              <div className="truncate text-[10px] leading-tight text-white/70">{template.title}</div>
            )}
          </div>
          <span
            title={`${template.form} / ${rarity.label}`}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/30"
            style={{ color: rarity.accent }}
          >
            <Icon name={FORM_ICON[template.form] ?? "star"} className="h-4 w-4" />
          </span>
        </div>

        {/* art */}
        <div className="art-window min-h-0 flex-[11]">
          <Portrait template={template} />

          {/* reserved for the per-card-type special ability */}
          {template.special && (
            <div className="absolute left-2 top-5 flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold">
              <Icon name="star" className="h-3 w-3" style={{ color: rarity.accent }} />
              {template.special.name}
            </div>
          )}

          {instance && (
            <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
              {instance.modifiers.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  <ModChips modifiers={instance.modifiers} />
                </div>
              )}
              <HpBar hp={instance.hp} maxHp={instance.maxHp} />
            </div>
          )}
        </div>

        {/* stats and abilities */}
        <div className="flex min-h-0 flex-[9] flex-col justify-between gap-1.5 px-2.5 pb-2.5 pt-2">
          <div className="space-y-1">
            <StatRow stat="atk" value={template.stats.atk} />
            <StatRow stat="def" value={template.stats.def} />
            <StatRow stat="spd" value={template.stats.spd} />
          </div>
          <div className="space-y-1">
            {template.activeAbilities.map((ab, i) => (
              <AbilityRow key={ab.id} ability={ab} cooldownLeft={instance?.cooldowns?.[i] ?? 0} />
            ))}
          </div>
        </div>
      </div>

      {/* a sibling of the card (not inside it) so a button never sits inside a button */}
      {onInspect && (
        <button
          type="button"
          aria-label={`${template.name} details`}
          onClick={onInspect}
          className="absolute right-2 top-[3.4rem] z-10 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-xs font-extrabold text-white transition hover:bg-black/80"
        >
          i
        </button>
      )}
    </div>
  );
}
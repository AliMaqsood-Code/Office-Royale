import Portrait from "./Portrait.jsx";
import CostBadge from "./CostBadge.jsx";
import HpBar from "./HpBar.jsx";
import ModChips from "./ModChips.jsx";
import Icon from "./Icon.jsx";
import { abilityIcon, STAT_META } from "../../lib/cardStyle.js";

function Entry({ icon, name, tag, text, danger = false, className = "" }) {
  return (
    <div className={`flex items-start gap-1.5 ${className}`}>
      <span className={`cd-ico2 ${danger ? "cd-ico2-bad" : ""}`}>
        <Icon name={icon} className="h-3 w-3" />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-baseline gap-1">
          <span className="truncate text-xs font-extrabold uppercase">{name}</span>
          {tag && <span className="cd-dim ml-auto shrink-0 text-[10px] font-bold">{tag}</span>}
        </div>
        {text && <p className="cd-dim line-clamp-1 text-[10px]">{text}</p>}
      </div>
    </div>
  );
}

// The wide card for a chosen or active fighter, with live HP and cooldowns.
export default function CardSelected({ template, instance, defending = false, isTurn = false, onInspect }) {
  const hp = instance?.hp ?? template.stats.hp;
  const maxHp = instance?.maxHp ?? template.stats.hp;
  const out = Boolean(instance) && !instance.alive;
  const mods = instance?.modifiers ?? [];
  const glow = isTurn && !out;

  return (
    <div className="relative w-full max-w-lg">
      <div
        data-ring={glow ? "turn" : undefined}
        className={`ccard flex-row gap-2.5 p-2 ${glow ? "card-pulse" : ""} ${
          out ? "opacity-60 grayscale" : ""
        }`}
      >
        <div className="relative w-[34%] shrink-0">
          <div className="cd-art h-full min-h-32">
            <Portrait template={template} />
          </div>
          <CostBadge cost={template.cost} className="absolute -left-3 -top-3 z-10" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5 pr-1">
          <div className="cd-name truncate text-base uppercase leading-tight">
            {template.name}
            {template.title ? ` - ${template.title}` : ""}
          </div>

          <div className="flex items-center gap-1.5">
            <Icon name="heart" className="h-3.5 w-3.5 shrink-0 text-hplow" />
            <span className="text-xs font-extrabold tabular-nums">
              {hp}/{maxHp}
            </span>
            <HpBar hp={hp} maxHp={maxHp} thin showText={false} className="flex-1" />
          </div>

          <div className="flex gap-2.5 text-[11px] font-extrabold">
            {["atk", "def", "spd"].map((k) => (
              <span key={k} className="flex items-center gap-0.5">
                <Icon name={STAT_META[k].icon} className={`h-3 w-3 ${STAT_META[k].text}`} />
                {template.stats[k]}
              </span>
            ))}
          </div>

          {(defending || mods.length > 0) && (
            <div className="flex flex-wrap gap-1">
              {defending && <span className="cd-tag text-def">SHIELD</span>}
              <ModChips modifiers={mods} />
            </div>
          )}

          <Entry icon="star" name={template.passive.name} tag="passive" text={template.passive.description} />
          {template.activeAbilities.map((ab, i) => {
            const left = instance?.cooldowns?.[i] ?? 0;
            const tag = left > 0 ? `ready in ${left}` : ab.cooldown > 0 ? `CD ${ab.cooldown}` : "ready";
            return <Entry key={ab.id} icon={abilityIcon(ab)} name={ab.name} tag={tag} text={ab.description} />;
          })}
          <Entry
            icon="arrowDown"
            name={template.weakness.name}
            tag="weakness"
            text={template.weakness.description}
            danger
            className="pr-5"
          />
        </div>
      </div>

      {onInspect && (
        <button
          type="button"
          aria-label={`${template.name} details`}
          onClick={onInspect}
          className="cd-i cd-i-br"
        >
          i
        </button>
      )}
    </div>
  );
}
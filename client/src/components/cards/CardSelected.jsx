import Portrait from "./Portrait.jsx";
import HpBar from "./HpBar.jsx";
import ModChips from "./ModChips.jsx";
import Icon from "./Icon.jsx";
import { rarityOf, abilityIcon } from "../../lib/cardStyle.js";

function Row({ icon, name, tag, tone = "" }) {
  return (
    <div className="cd-chip flex items-center gap-1.5 px-1.5 py-1 text-xs">
      <Icon name={icon} className={`h-3.5 w-3.5 shrink-0 ${tone}`} />
      <span className="min-w-0 flex-1 truncate font-extrabold">{name}</span>
      <span className="cd-dim shrink-0 text-[10px] font-bold uppercase">{tag}</span>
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
    <div className="relative w-full max-w-md">
      <div
        data-ring={glow ? "turn" : undefined}
        style={{ "--rar": rarityOf(template).c1 }}
        className={`ccard flex-row ${glow ? "card-pulse" : ""} ${out ? "opacity-60 grayscale" : ""}`}
      >
        {template.cost != null && (
          <span className="cost-badge absolute left-2.5 top-3 z-10">{template.cost}</span>
        )}

        <div className="w-[38%] shrink-0 p-1.5 pr-0 pt-2">
          <div className="cd-frame h-full min-h-40 overflow-hidden rounded-lg">
            <Portrait template={template} />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2 pl-2.5 pt-3">
          <div className="pr-6">
            <div className="cd-name truncate text-lg leading-tight">{template.name}</div>
            {template.role && <div className="cd-dim truncate text-[11px] font-bold">{template.role}</div>}
          </div>

          <HpBar hp={hp} maxHp={maxHp} />

          {(defending || mods.length > 0) && (
            <div className="flex flex-wrap gap-1">
              {defending && (
                <span className="rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-def">
                  SHIELD
                </span>
              )}
              <ModChips modifiers={mods} />
            </div>
          )}

          <Row icon="star" name={template.passive.name} tag="passive" />
          {template.activeAbilities.map((ab, i) => {
            const left = instance?.cooldowns?.[i] ?? 0;
            const tag = left > 0 ? `ready in ${left}` : ab.cooldown > 0 ? `CD ${ab.cooldown}` : "ready";
            return <Row key={ab.id} icon={abilityIcon(ab)} name={ab.name} tag={tag} />;
          })}
          <Row icon="arrowDown" name={template.weakness.name} tag="weakness" tone="text-hplow" />
        </div>
      </div>

      {onInspect && (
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
import { useEffect } from "react";
import Portrait from "./Portrait.jsx";
import Icon from "./Icon.jsx";
import { StatRow } from "./parts.jsx";
import { rarityOf, cardVars, FORM_ICON, abilityIcon } from "../../lib/cardStyle.js";

function Section({ title, tone = "text-white/60", children }) {
  return (
    <div className="rounded-xl bg-black/30 p-2.5">
      <div className={`text-[10px] font-bold uppercase tracking-widest ${tone}`}>{title}</div>
      <div className="mt-1 space-y-2">{children}</div>
    </div>
  );
}

function Entry({ icon, name, note, description }) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        {icon && <Icon name={icon} className="h-3.5 w-3.5 shrink-0" />}
        <span className="flex-1 text-sm font-bold">{name}</span>
        {note && <span className="text-[11px] font-semibold text-white/70">{note}</span>}
      </div>
      <p className="text-xs leading-snug text-white/75">{description}</p>
    </div>
  );
}

export default function CardDetail({ template, instance, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rarity = rarityOf(template);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} details`}
        style={cardVars(rarity)}
        onClick={(e) => e.stopPropagation()}
        className="tcard max-h-[92vh] w-full max-w-sm overflow-y-auto p-3"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-xl font-extrabold uppercase tracking-wide">{template.name}</div>
            <div className="flex items-center gap-1.5 text-xs text-white/80">
              <span style={{ color: rarity.accent }}>
                <Icon name={FORM_ICON[template.form] ?? "star"} className="inline h-3.5 w-3.5" />
              </span>
              {template.form} / {rarity.label}
              {template.title ? ` / ${template.title}` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-black/40 text-lg font-bold hover:bg-black/60"
          >
            x
          </button>
        </div>

        <div className="art-window mt-2 aspect-[16/9]">
          <Portrait template={template} />
        </div>

        <div className="mt-3 space-y-1.5">
          <StatRow
            stat="hp"
            value={instance?.hp ?? template.stats.hp}
            max={instance?.maxHp ?? undefined}
            display={instance ? `${instance.hp}/${instance.maxHp}` : undefined}
          />
          <StatRow stat="atk" value={template.stats.atk} />
          <StatRow stat="def" value={template.stats.def} />
          <StatRow stat="spd" value={template.stats.spd} />
        </div>

        <div className="mt-3 space-y-2">
          {template.special && (
            <Section title="Special" tone="text-hpmid">
              <Entry icon="star" name={template.special.name} description={template.special.description} />
            </Section>
          )}
          <Section title="Passive">
            <Entry name={template.passive.name} description={template.passive.description} />
          </Section>
          <Section title="Abilities">
            {template.activeAbilities.map((ab, i) => {
              const left = instance?.cooldowns?.[i] ?? 0;
              const note = left > 0 ? `ready in ${left}` : ab.cooldown > 0 ? `cooldown ${ab.cooldown}` : "no cooldown";
              return (
                <Entry key={ab.id} icon={abilityIcon(ab)} name={ab.name} note={note} description={ab.description} />
              );
            })}
          </Section>
          <Section title="Weakness" tone="text-hplow">
            <Entry name={template.weakness.name} description={template.weakness.description} />
          </Section>
        </div>
      </div>
    </div>
  );
}
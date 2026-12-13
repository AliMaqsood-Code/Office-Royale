import { useEffect } from "react";
import Portrait from "./Portrait.jsx";
import Icon from "./Icon.jsx";
import { StatRow } from "./parts.jsx";
import { rarityOf, abilityIcon } from "../../lib/cardStyle.js";

function Section({ title, tone = "cd-dim", children }) {
  return (
    <div className="cd-chip p-2.5">
      <div className={`text-[10px] font-extrabold uppercase tracking-widest ${tone}`}>{title}</div>
      <div className="mt-1 space-y-2">{children}</div>
    </div>
  );
}

function Entry({ icon, name, note, text }) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        {icon && <Icon name={icon} className="h-3.5 w-3.5 shrink-0" />}
        <span className="flex-1 text-sm font-extrabold">{name}</span>
        {note && <span className="cd-dim text-[11px] font-bold">{note}</span>}
      </div>
      <p className="cd-dim text-xs leading-snug">{text}</p>
    </div>
  );
}

// partnerAlive: true / false for the viewer's own cards, undefined when unknown.
export default function CardDetail({ template, instance, partnerAlive, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rarity = rarityOf(template);
  const hp = instance?.hp ?? template.stats.hp;
  const maxHp = instance?.maxHp ?? template.stats.hp;
  const subtitle = [template.role, template.form, rarity.label].filter(Boolean).join(" / ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} details`}
        style={{ "--rar": rarity.c1 }}
        onClick={(e) => e.stopPropagation()}
        className="ccard max-h-[92vh] w-full max-w-md overflow-y-auto p-3 pt-4"
      >
        <div className="flex items-start gap-2">
          {template.cost != null && <span className="cost-badge">{template.cost}</span>}
          <div className="min-w-0 flex-1">
            <div className="cd-name truncate text-xl leading-tight">{template.name}</div>
            <div className="cd-dim text-xs font-bold">{subtitle}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cd-chip grid h-8 w-8 shrink-0 place-items-center text-lg font-extrabold"
          >
            x
          </button>
        </div>

        {template.quote && (
          <p className="cd-dim mt-2 text-sm font-semibold italic">&ldquo;{template.quote}&rdquo;</p>
        )}

        <div className="mt-2 flex gap-2.5">
          <div className="cd-frame aspect-[3/4] w-2/5 shrink-0 overflow-hidden rounded-lg">
            <Portrait template={template} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
            <StatRow
              stat="hp"
              value={hp}
              max={maxHp}
              display={instance ? `${hp}/${maxHp}` : undefined}
            />
            <StatRow stat="atk" value={template.stats.atk} />
            <StatRow stat="def" value={template.stats.def} />
            <StatRow stat="spd" value={template.stats.spd} />
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <Section title="Passive">
            <Entry name={template.passive.name} text={template.passive.description} />
          </Section>

          <Section title="Abilities">
            {template.activeAbilities.map((ab, i) => {
              const left = instance?.cooldowns?.[i] ?? 0;
              const note =
                left > 0 ? `ready in ${left}` : ab.cooldown > 0 ? `cooldown ${ab.cooldown}` : "no cooldown";
              return (
                <Entry key={ab.id} icon={abilityIcon(ab)} name={ab.name} note={note} text={ab.description} />
              );
            })}
          </Section>

          <Section title="Weakness" tone="text-hplow">
            <Entry name={template.weakness.name} text={template.weakness.description} />
          </Section>

          {template.synergy && (
            <Section title="Synergy">
              <Entry
                name="Team bonus"
                note={partnerAlive === undefined ? undefined : partnerAlive ? "ACTIVE" : "inactive"}
                text={template.synergy.description}
              />
            </Section>
          )}

          {template.attributes?.length > 0 && (
            <Section title="Office stats (just for fun)">
              {template.attributes.map((a) => (
                <div key={a.name} className="flex items-center gap-2 text-xs">
                  <span className="w-28 shrink-0 truncate font-bold">{a.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/25">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${a.value * 10}%`, background: "var(--cd-badge)" }}
                    />
                  </div>
                  <span className="w-9 text-right font-extrabold tabular-nums">{a.value}/10</span>
                </div>
              ))}
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
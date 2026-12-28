import { useEffect, useState } from "react";
import Portrait from "./Portrait.jsx";
import CostBadge from "./CostBadge.jsx";
import Icon from "./Icon.jsx";
import { StatRow } from "./parts.jsx";
import { rarityOf, abilityIcon } from "../../lib/cardStyle.js";

function Section({ title, tone = "cd-dim", children }) {
  return (
    <div className="cd-chip p-2.5">
      <div className={`text-[10px] font-extrabold uppercase tracking-widest ${tone}`}>{title}</div>
      <div className="mt-1.5 space-y-2">{children}</div>
    </div>
  );
}

function Entry({ icon, name, note, text, danger = false }) {
  return (
    <div className="flex items-start gap-2">
      {icon && (
        <span className={`cd-ico2 mt-0.5 ${danger ? "cd-ico2-bad" : ""}`}>
          <Icon name={icon} className="h-3 w-3" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-extrabold">{name}</span>
          {note && <span className="cd-dim ml-auto text-[11px] font-bold">{note}</span>}
        </div>
        <p className="cd-dim text-xs leading-snug">{text}</p>
      </div>
    </div>
  );
}

// partnerAlive: true / false for the viewer's own cards, undefined when unknown.
// On wide screens everything fits side by side. On phones it splits into two tabs.
export default function CardDetail({ template, instance, partnerAlive, onClose }) {
  const [tab, setTab] = useState("fight");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rarity = rarityOf(template);
  const hp = instance?.hp ?? template.stats.hp;
  const maxHp = instance?.maxHp ?? template.stats.hp;
  const subtitle = [template.role, template.form, rarity.label].filter(Boolean).join(" / ");
  const hasProfile = Boolean(template.synergy || template.attributes?.length);
  const current = hasProfile ? tab : "fight";
  const show = (t) => (current === t ? "" : "hidden sm:block");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} details`}
        onClick={(e) => e.stopPropagation()}
        className="ccard block max-h-[96dvh] w-full max-w-3xl overflow-y-auto p-3"
      >
        <div className="flex items-start gap-2.5">
          <CostBadge cost={template.cost} />
          <div className="min-w-0 flex-1">
            <div className="cd-name truncate text-xl uppercase leading-tight">
              {template.name}
              {template.title ? ` - ${template.title}` : ""}
            </div>
            <div className="cd-dim text-xs font-bold">{subtitle}</div>
            {template.quote && (
              <p className="cd-dim mt-1 line-clamp-2 text-sm font-semibold italic">
                &ldquo;{template.quote}&rdquo;
              </p>
            )}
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

        {hasProfile && (
          <div className="mt-2 flex gap-1.5 sm:hidden">
            {[
              ["fight", "Fight"],
              ["profile", "Profile"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                  current === id ? "cd-pill" : "cd-chip"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-2 grid gap-2 sm:grid-cols-[14rem_1fr] sm:gap-3">
          {/* left: portrait, stats, office stats */}
          <div className="space-y-2">
            <div className={show("fight")}>
              <div className="flex gap-2.5 sm:block">
                <div className="cd-art aspect-square w-28 shrink-0 sm:aspect-[4/3] sm:w-full">
                  <Portrait template={template} />
                </div>
                <div className="flex-1 space-y-1.5 sm:mt-2.5">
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
            </div>

            {template.attributes?.length > 0 && (
              <div className={show("profile")}>
                <Section title="Office stats (just for fun)">
                  {template.attributes.map((a) => (
                    <div key={a.name} className="flex items-center gap-2 text-xs">
                      <span className="w-24 shrink-0 truncate font-bold">{a.name}</span>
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
              </div>
            )}
          </div>

          {/* right: passive, abilities, weakness, synergy */}
          <div className="space-y-2">
            <div className={`${show("fight")} space-y-2`}>
              <Section title="Passive">
                <Entry icon="star" name={template.passive.name} text={template.passive.description} />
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
                <Entry icon="arrowDown" name={template.weakness.name} text={template.weakness.description} danger />
              </Section>
            </div>

            {template.synergy && (
              <div className={show("profile")}>
                <Section title="Synergy">
                  <Entry
                    icon="plus"
                    name="Team bonus"
                    note={partnerAlive === undefined ? undefined : partnerAlive ? "ACTIVE" : "inactive"}
                    text={template.synergy.description}
                  />
                </Section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
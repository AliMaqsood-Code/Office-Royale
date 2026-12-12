import { useState } from "react";
import cards from "../../../server/src/data/cards.json";
import CardFull from "../components/cards/CardFull.jsx";
import CardField from "../components/cards/CardField.jsx";
import CardMini from "../components/cards/CardMini.jsx";
import CardDetail from "../components/cards/CardDetail.jsx";

// Example of the reserved "special" slot (no real card has one yet).
const templates = cards.map((c, i) =>
  i === 1
    ? {
        ...c,
        special: { name: "Night Shift", description: "Placeholder for a future card-type special ability." },
      }
    : c
);

function fakeInstance(t, i, { hpPct, buffs, cooldown }) {
  const maxHp = t.stats.hp;
  const hp = Math.round((maxHp * hpPct) / 100);
  return {
    instanceId: `${t.id}#${i}`,
    templateId: t.id,
    hp,
    maxHp,
    alive: hp > 0,
    cooldowns: cooldown ? [2, 1] : [0, 0],
    modifiers: buffs
      ? [
          { stat: "atk", amount: 4, turnsLeft: 2 },
          { stat: "def", amount: -3, turnsLeft: null },
        ]
      : [],
  };
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-extrabold">{title}</h2>
      {hint && <p className="mb-3 text-xs text-dim">{hint}</p>}
      {children}
    </section>
  );
}

export default function Gallery() {
  const [hpPct, setHpPct] = useState(100);
  const [buffs, setBuffs] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [defending, setDefending] = useState(false);
  const [afk, setAfk] = useState(false);
  const [turn, setTurn] = useState(false);
  const [out, setOut] = useState(false);
  const [targetable, setTargetable] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);

  const opts = { hpPct, buffs, cooldown };
  const instances = templates.map((t, i) => fakeInstance(t, i + 1, opts));

  return (
    <div className="mx-auto max-w-6xl p-4 pb-16">
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-x-5 gap-y-2 bg-bg/95 px-4 py-3 backdrop-blur">
        <a href="/" className="text-sm text-accent underline">
          Back to game
        </a>
        <label className="flex items-center gap-2 text-sm">
          HP {hpPct}%
          <input
            type="range"
            min="0"
            max="100"
            value={hpPct}
            onChange={(e) => setHpPct(Number(e.target.value))}
          />
        </label>
        <Toggle label="Buffs" checked={buffs} onChange={setBuffs} />
        <Toggle label="Cooldowns" checked={cooldown} onChange={setCooldown} />
        <Toggle label="Defending" checked={defending} onChange={setDefending} />
        <Toggle label="AFK" checked={afk} onChange={setAfk} />
        <Toggle label="Their turn" checked={turn} onChange={setTurn} />
        <Toggle label="Eliminated" checked={out} onChange={setOut} />
        <Toggle label="Targetable" checked={targetable} onChange={setTargetable} />
      </div>

      <Section
        title="Full cards"
        hint="Hand and selection screen. Click a card to select it, click the i for full details."
      >
        <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-6">
          {templates.map((t, i) => (
            <CardFull
              key={t.id}
              template={t}
              instance={instances[i]}
              selected={selected === t.id}
              onClick={() => setSelected(selected === t.id ? null : t.id)}
              onInspect={() => setDetail(i)}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Field cards"
        hint="A player's active character on the battlefield. The last one is a hidden pick."
      >
        <div className="flex flex-wrap gap-6">
          {templates.map((t, i) => (
            <CardField
              key={t.id}
              template={t}
              instance={instances[i]}
              owner={{ name: `Player ${i + 1}`, alive: !out, afk, defending, cardsLeft: out ? 0 : 3 }}
              cardsTotal={4}
              isTurn={turn && i === 0}
              isMe={i === 0}
              targetable={targetable && i !== 0}
              onClick={() => {}}
            />
          ))}
          <CardField
            template={null}
            instance={null}
            owner={{ name: "Player 7", alive: true, cardsLeft: 4, status: "choosing..." }}
            cardsTotal={4}
          />
        </div>
      </Section>

      <Section title="Bench" hint="Mini cards. The first is active, the last one is defeated.">
        <div className="flex gap-4">
          {templates.slice(0, 4).map((t, i) => (
            <CardMini
              key={t.id}
              template={t}
              instance={i === 3 ? fakeInstance(t, 9, { ...opts, hpPct: 0 }) : instances[i]}
              active={i === 0}
              onClick={() => {}}
            />
          ))}
        </div>
      </Section>

      {detail !== null && (
        <CardDetail
          template={templates[detail]}
          instance={instances[detail]}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
import { useState } from "react";
import cards from "../../../server/src/data/cards.json";
import CardCompact from "../components/cards/CardCompact.jsx";
import CardSelected from "../components/cards/CardSelected.jsx";
import CardField from "../components/cards/CardField.jsx";
import CardDetail from "../components/cards/CardDetail.jsx";
import { CARD_SKINS, setCardSkin } from "../lib/theme.js";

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
    <label className="flex cursor-pointer items-center gap-1.5 text-sm font-bold">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="mt-8">
      <h2 className="display-font text-xl text-[#5b2d0d]">{title}</h2>
      {hint && <p className="mb-3 text-xs font-bold text-[#7a5a35]">{hint}</p>}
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
  const [skin, setSkin] = useState(document.documentElement.dataset.cards ?? "breakroom");
  const pickSkin = (id) => {
    setCardSkin(id);
    setSkin(id);
  };

  const opts = { hpPct, buffs, cooldown };
  const instances = cards.map((t, i) => fakeInstance(t, i + 1, opts));

  return (
    <div className="scene">
      <div className="mx-auto max-w-6xl p-4 pb-16">
        <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-x-5 gap-y-2 bg-[#b5803f]/95 px-4 py-3 backdrop-blur">
          <a href="/" className="text-sm font-extrabold underline">
            Back to game
          </a>
          <div className="flex gap-1">
            {CARD_SKINS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => pickSkin(s.id)}
                className={`rounded-md border-2 border-[#5b2d0d] px-2 py-1 text-xs font-extrabold ${
                  skin === s.id ? "bg-[#5b2d0d] text-white" : "bg-[#fff3d6] text-[#5b2d0d]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-bold">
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

        <Section title="Hand cards" hint="Tap to select, tap the i for details.">
          <div className="flex flex-wrap gap-4">
            {cards.map((t, i) => (
              <CardCompact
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

        <Section title="Bench" hint="The small version. The first is active, the last is defeated.">
          <div className="flex flex-wrap gap-3">
            {cards.slice(0, 4).map((t, i) => (
              <CardCompact
                key={t.id}
                size="sm"
                template={t}
                instance={i === 3 ? fakeInstance(t, 9, { ...opts, hpPct: 0 }) : instances[i]}
                active={i === 0}
                onClick={() => {}}
              />
            ))}
          </div>
        </Section>

        <Section title="Selected card" hint="The wide card for your active fighter.">
          <div className="flex flex-wrap gap-5">
            {cards.slice(0, 2).map((t, i) => (
              <CardSelected
                key={t.id}
                template={t}
                instance={instances[i]}
                defending={defending}
                isTurn={turn && i === 0}
                onInspect={() => setDetail(i)}
              />
            ))}
          </div>
        </Section>

        <Section title="Table cards" hint="Opponents at the table. The last one is a hidden pick.">
          <div className="flex flex-wrap gap-5">
            {cards.map((t, i) => (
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

        {detail !== null && (
          <CardDetail
            template={cards[detail]}
            instance={instances[detail]}
            partnerAlive={true}
            onClose={() => setDetail(null)}
          />
        )}
      </div>
    </div>
  );
}
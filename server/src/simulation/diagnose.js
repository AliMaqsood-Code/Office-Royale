import { loadCards } from "../game/deckManager.js";
import { RULES } from "../config/gameRules.js";
import { runMatch } from "./matchRunner.js";
import { bots } from "./botPlayer.js";

// Usage: node diagnose.js <matches> <players> <handSize> <bot> '<json overrides>'
const [matchesArg, playersArg, handArg, botArg, overrideArg] = process.argv.slice(2);
const matches = Number(matchesArg ?? 300);
const playerCount = Number(playersArg ?? 4);
const handSize = Number(handArg ?? 5);
const bot = bots[botArg ?? "smart"];
const ov = overrideArg ? JSON.parse(overrideArg) : {};
const rules = {
  ...RULES,
  ...ov,
  suddenDeath: { ...RULES.suddenDeath, ...ov.suddenDeath },
  defend: { ...RULES.defend, ...ov.defend },
};

const cards = loadCards();
const hpOf = Object.fromEntries(cards.map((c) => [c.id, c.stats.hp]));

// Turns the battle log text back into countable events
function classify(text) {
  let m;
  if (/braces for impact/.test(text)) return { type: "defend" };
  if (/switches in/.test(text)) return { type: "switch" };
  if ((m = text.match(/used Basic Attack.* for (\d+) damage/))) return { type: "attack", dmg: +m[1] };
  if ((m = text.match(/ used .+ for (\d+) damage\./))) return { type: "dmgAbility", dmg: +m[1] };
  if ((m = text.match(/ and recovered (\d+) HP/))) return { type: "healAbility", heal: +m[1] };
  if (/ used .+: (ATK|DEF|SPD|HP) [+-]\d/.test(text)) return { type: "buff" };
  if ((m = text.match(/recovers (\d+) HP/))) return { type: "passiveHeal", heal: +m[1] };
  if ((m = text.match(/reflects (\d+) damage/))) return { type: "reflect", dmg: +m[1] };
  return null;
}

const TURN_TYPES = ["attack", "dmgAbility", "healAbility", "buff", "switch", "defend"];
const mix = Object.fromEntries(TURN_TYPES.map((t) => [t, 0]));
const buckets = {};
const t = { rounds: 0, damage: 0, heal: 0, hits: 0, pool: 0, turns: 0 };

for (let i = 0; i < matches; i++) {
  const seed = Math.imul(i + 1, 2654435761) >>> 0;
  const r = runMatch({ cards, seed, playerCount, handSize, bot, rules });
  t.rounds += r.rounds;

  // HP that had to be removed to win = every card held by the losers
  for (const [pid, hand] of Object.entries(r.dealt)) {
    if (pid !== r.winner) t.pool += hand.reduce((s, id) => s + hpOf[id], 0);
  }

  for (const entry of r.log) {
    const ev = classify(entry.text);
    if (!ev) continue;
    const b = (buckets[Math.max(0, Math.floor((entry.round - 1) / 5))] ??= {
      damage: 0, heal: 0, switches: 0,
    });

    if (ev.dmg) { t.damage += ev.dmg; b.damage += ev.dmg; }
    if (ev.heal) { t.heal += ev.heal; b.heal += ev.heal; }
    if (ev.type === "attack" || ev.type === "dmgAbility") t.hits++;
    if (ev.type === "switch") b.switches++;
    if (TURN_TYPES.includes(ev.type)) { mix[ev.type]++; t.turns++; }
  }
}

const avg = (x) => (x / matches).toFixed(1);
const pct = (x) => `${((x / t.turns) * 100).toFixed(0)}%`;

console.log(`\n${matches} matches | ${playerCount} players | ${handSize} cards | ${bot.name} bot | ${JSON.stringify(ov)}`);

console.log("\nPER MATCH AVERAGES");
console.table([{
  rounds: avg(t.rounds),
  "player turns": avg(t.turns),
  "damage dealt": avg(t.damage),
  "HP pool of losers": avg(t.pool),
  "damage / pool": (t.damage / t.pool).toFixed(2),
  "healing done": avg(t.heal),
  "healing / damage": (t.heal / t.damage).toFixed(2),
  "avg hit size": (t.damage / t.hits).toFixed(1),
  "avg card HP": (t.pool / (matches * (playerCount - 1) * handSize)).toFixed(0),
}]);

console.log("WHAT TURNS ARE SPENT ON");
console.table([{
  "basic attack": pct(mix.attack),
  "damage ability": pct(mix.dmgAbility),
  "heal ability": pct(mix.healAbility),
  "buff": pct(mix.buff),
  "switch": pct(mix.switch),
  "defend": pct(mix.defend),
}]);

console.log("PER MATCH, BY ROUND RANGE");
console.table(
  Object.keys(buckets).map(Number).sort((a, b) => a - b).map((k) => ({
    rounds: `${k * 5 + 1}-${k * 5 + 5}`,
    damage: avg(buckets[k].damage),
    healing: avg(buckets[k].heal),
    switches: avg(buckets[k].switches),
  }))
);
import { loadCards } from "../game/deckManager.js";
import { RULES } from "../config/gameRules.js";
import { runMatch } from "./matchRunner.js";
import { bots } from "./botPlayer.js";

const SECS_PER_TURN = 10; // assumed average human turn length

// Usage: node sweep.js <matches> <players> <handSize> <bot> '<json>' '<json>' ...
// Scenario keys: label, players, hand, cards (per-card overrides), or any rule name.
const [matchesArg, playersArg, handArg, botArg, ...scenarioArgs] = process.argv.slice(2);
const matches = Number(matchesArg ?? 300);
const basePlayers = Number(playersArg ?? 4);
const baseHand = Number(handArg ?? 5);
const bot = bots[botArg ?? "smart"];
const scenarios = scenarioArgs.length ? scenarioArgs.map((s) => JSON.parse(s)) : [{}];

const baseCards = loadCards();
const pct = (x) => `${(x * 100).toFixed(0)}%`;

// Deep-merge a patch into a card (arrays merge by index; null skips an item)
function merge(base, patch) {
  if (Array.isArray(base) && Array.isArray(patch)) {
    return base.map((item, i) => (patch[i] == null ? item : merge(item, patch[i])));
  }
  if (base && typeof base === "object" && patch && typeof patch === "object") {
    const out = { ...base };
    for (const k of Object.keys(patch)) out[k] = merge(base[k], patch[k]);
    return out;
  }
  return patch;
}
const withOverrides = (cards, patches = {}) =>
  cards.map((c) => (patches[c.id] ? merge(c, patches[c.id]) : c));

const med = (arr) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];
const rows = [];
const strengthRows = [];

for (const ov of scenarios) {
  const rules = {
    ...RULES,
    ...ov,
    suddenDeath: { ...RULES.suddenDeath, ...ov.suddenDeath },
    defend: { ...RULES.defend, ...ov.defend },
  };
  const playerCount = ov.players ?? basePlayers;
  const handSize = ov.hand ?? baseHand;
  const cards = withOverrides(baseCards, ov.cards);
  const label = ov.label ?? JSON.stringify(ov);

  const results = [];
  for (let i = 0; i < matches; i++) {
    const seed = Math.imul(i + 1, 2654435761) >>> 0;
    results.push(runMatch({ cards, seed, playerCount, handSize, bot, rules }));
  }

  const decided = results.filter((r) => r.winner !== "draw");
  const medTurns = med(results.map((r) => r.turns));

  const seatWins = {};
  for (const r of decided) seatWins[r.winner] = (seatWins[r.winner] ?? 0) + 1;
  const seatRates = Array.from(
    { length: playerCount },
    (_, i) => (seatWins[`p${i + 1}`] ?? 0) / decided.length
  );

  const held = {};
  const wonWith = {};
  for (const r of decided) {
    for (const [pid, hand] of Object.entries(r.dealt)) {
      for (const t of hand) {
        held[t] = (held[t] ?? 0) + 1;
        if (pid === r.winner) wonWith[t] = (wonWith[t] ?? 0) + 1;
      }
    }
  }

  rows.push({
    scenario: label,
    "median turns": medTurns,
    "est. minutes": ((medTurns * SECS_PER_TURN) / 60).toFixed(1),
    "1st out at turn": med(results.map((r) => r.firstOut ?? r.turns)),
    draws: results.length - decided.length,
    "seat win %": `${pct(Math.min(...seatRates))}-${pct(Math.max(...seatRates))}`,
  });

  const strength = { scenario: label };
  for (const c of cards) {
    strength[c.id.replace("_normal", "")] = (((wonWith[c.id] ?? 0) / (held[c.id] || 1)) * playerCount).toFixed(2);
  }
  const vals = cards.map((c) => ((wonWith[c.id] ?? 0) / (held[c.id] || 1)) * playerCount);
  strength["spread"] = (Math.max(...vals) - Math.min(...vals)).toFixed(2);
  strengthRows.push(strength);
}

console.log("base rules:", JSON.stringify({
  damageMultiplier: RULES.damageMultiplier,
  defenseK: RULES.defenseK,
  handSizes: RULES.handSizes,
}));
console.log(`\n${matches} matches each | ${bot.name} bot | defaults: ${basePlayers} players, ${baseHand} cards`);
console.table(rows);
console.log("CARD STRENGTH (1.00 = average)");
console.table(strengthRows);
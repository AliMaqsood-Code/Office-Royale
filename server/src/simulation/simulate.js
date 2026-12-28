import { loadCards } from "../game/deckManager.js";
import { RULES } from "../config/gameRules.js";
import { runMatch } from "./matchRunner.js";
import { bots } from "./botPlayer.js";

const [matchesArg, playersArg, handArg, botArg] = process.argv.slice(2);
const matches = Number(matchesArg ?? 500);
const playerCount = Number(playersArg ?? 4);
const handSize = Number(handArg ?? 5);
const bot = bots[botArg ?? "smart"];
if (!bot) throw new Error(`Unknown bot. Use: ${Object.keys(bots).join(", ")}`);

const cards = loadCards();
const results = [];
const t0 = Date.now();
for (let i = 0; i < matches; i++) {
  // Spread the seeds out so consecutive matches aren't correlated
  const seed = Math.imul(i + 1, 2654435761) >>> 0;
  results.push(runMatch({ cards, seed, playerCount, handSize, bot }));
}
const ms = Date.now() - t0;

const pct = (x) => `${(x * 100).toFixed(1)}%`;
const decided = results.filter((r) => r.winner !== "draw");

console.log(`\n${matches} matches | ${playerCount} players | ${handSize} cards | ${bot.name} bot | ${ms} ms`);

// ---- Match length ----
const rounds = results.map((r) => r.rounds).sort((a, b) => a - b);
const q = (p) => rounds[Math.min(rounds.length - 1, Math.floor(p * rounds.length))];
console.log("\nMATCH LENGTH (rounds)");
console.log(`  median ${q(0.5)} | 90th pct ${q(0.9)} | max ${rounds[rounds.length - 1]}`);
console.log(
  `  reached sudden death (round ${RULES.suddenDeath.startRound}+): ` +
    pct(results.filter((r) => r.rounds >= RULES.suddenDeath.startRound).length / results.length)
);
console.log(`  draws: ${matches - decided.length}`);

// ---- Fairness by seat and turn position ----
const byPos = Array(playerCount).fill(0);
const bySeat = {};
for (const r of decided) {
  byPos[r.order.indexOf(r.winner)]++;
  bySeat[r.winner] = (bySeat[r.winner] ?? 0) + 1;
}
console.log(`\nWIN RATE BY TURN POSITION (fair = ${pct(1 / playerCount)})`);
console.table(byPos.map((w, i) => ({ position: i + 1, "win rate": pct(w / decided.length) })));

console.log(`WIN RATE BY SEAT (fair = ${pct(1 / playerCount)})`);
console.table(
  Object.keys(bySeat).sort().map((s) => ({ seat: s, "win rate": pct(bySeat[s] / decided.length) }))
);

// ---- Card strength (1.00 = average) ----
const stat = {};
const row = (t) => (stat[t] ??= { held: 0, heldByWinner: 0, started: 0, startedWins: 0 });
for (const r of decided) {
  for (const [pid, hand] of Object.entries(r.dealt)) {
    for (const t of hand) {
      row(t).held++;
      if (pid === r.winner) row(t).heldByWinner++;
    }
    const s = row(r.starters[pid]);
    s.started++;
    if (pid === r.winner) s.startedWins++;
  }
}
console.log("CARD STRENGTH (1.00 = average, higher = stronger)");
console.table(
  Object.entries(stat).map(([card, s]) => ({
    card,
    "in winning hand": ((s.heldByWinner / s.held) * playerCount).toFixed(2),
    "as starter": s.started ? ((s.startedWins / s.started) * playerCount).toFixed(2) : "-",
  }))
);
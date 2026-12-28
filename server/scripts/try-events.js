import { loadCards } from "../src/game/deckManager.js";
import { runMatch } from "../src/simulation/matchRunner.js";
import { bots } from "../src/simulation/botPlayer.js";

const cards = loadCards();
const known = new Set(["action", "damage", "heal", "buff", "defend", "switch", "defeated", "eliminated", "timeout"]);
const counts = {};
let problems = 0;
const bad = (msg) => {
  problems++;
  console.log("PROBLEM:", msg);
};

const MATCHES = 200;
for (let i = 0; i < MATCHES; i++) {
  const seed = Math.imul(i + 1, 2654435761) >>> 0;
  const playerCount = 2 + (i % 4);
  const handSize = [3, 4, 5][i % 3];
  const r = runMatch({ cards, seed, playerCount, handSize, bot: bots.fair });

  let last = 0;
  const lost = {};
  const outFlags = {};
  for (const e of r.events) {
    counts[e.type] = (counts[e.type] ?? 0) + 1;
    if (!known.has(e.type)) bad(`unknown event type "${e.type}" (seed ${seed})`);
    if (!(e.seq > last)) bad(`seq not increasing (seed ${seed})`);
    last = e.seq;
    if (e.type === "damage" && !(e.amount > 0)) bad(`damage without an amount (seed ${seed})`);
    if (e.type === "eliminated") bad(`unexpected eliminated event in a bot match (seed ${seed})`);
    if (e.type === "defeated") {
      lost[e.target] = (lost[e.target] ?? 0) + 1;
      if (e.out) outFlags[e.target] = (outFlags[e.target] ?? 0) + 1;
    }
  }

  // everyone who didn't win lost every card and was flagged "out" exactly once
  for (const id of Object.keys(r.dealt)) {
    if (id === r.winner) {
      if (outFlags[id]) bad(`${id} won but was flagged out (seed ${seed})`);
      continue;
    }
    if (lost[id] !== r.dealt[id].length) {
      bad(`${id} lost ${lost[id] ?? 0} cards, expected ${r.dealt[id].length} (seed ${seed})`);
    }
    if (outFlags[id] !== 1) bad(`${id} flagged out ${outFlags[id] ?? 0} times (seed ${seed})`);
  }
}

console.log(`${MATCHES} matches checked, ${problems} problems`);
console.log("events by type:", counts);
import { loadCards } from "../deckManager.js";
import { createMatch, selectCharacter, getActive } from "../gameEngine.js";
import { getStat } from "../stats.js";

const match = createMatch({
  cards: loadCards(),
  players: [
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
    { id: "carol", name: "Carol" },
  ],
  handSize: 5,
  seed: 42,
});

console.log("Phase:", match.state.phase);

// Everyone picks their first card
for (const p of Object.values(match.state.players)) {
  const res = selectCharacter(match, p.id, p.hand[0].instanceId);
  console.log(p.name, "picks", p.hand[0].instanceId, res);
}

console.log("\nPhase:", match.state.phase);
console.log("Order:", match.state.order);
console.log("First up:", match.state.currentPlayerId);

console.log("\nEffective stats of each active:");
for (const id of match.state.order) {
  const a = getActive(match, id);
  const s = ["atk", "def", "spd"].map((k) => `${k}=${getStat(match.templates, a, k)}`);
  console.log(id, a.instanceId, `hp=${a.hp}`, s.join(" "));
}

console.log("\nLog:", match.state.log);
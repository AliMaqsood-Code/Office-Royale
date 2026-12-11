import { createRng } from "../rng.js";
import { loadCards, dealHands } from "../deckManager.js";

const cards = loadCards();
console.log(`Loaded ${cards.length} valid cards\n`);

const hands = dealHands(cards, ["alice", "bob", "carol"], 5, createRng(42));
for (const [player, hand] of Object.entries(hands)) {
  console.log(player, "->", hand.map((i) => i.instanceId).join(", "));
}

// Same seed must give the same deal
const again = dealHands(cards, ["alice", "bob", "carol"], 5, createRng(42));
console.log("\nReproducible:", JSON.stringify(hands) === JSON.stringify(again));
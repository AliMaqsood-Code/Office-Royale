import { loadCards } from "../deckManager.js";
import { createMatch, selectCharacter, performAction, getActive } from "../gameEngine.js";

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
for (const p of Object.values(match.state.players)) {
  selectCharacter(match, p.id, p.hand[0].instanceId);
}

function act(playerId, action) {
  const res = performAction(match, playerId, action);
  console.log(`${playerId} ${JSON.stringify(action)} ->`, res.ok ? "ok" : `FAILED: ${res.error}`);
}
function hp() {
  const line = Object.keys(match.state.players)
    .map((id) => `${id} ${getActive(match, id).hp}/${getActive(match, id).maxHp}`)
    .join(" | ");
  console.log(`   HP: ${line}  (round ${match.state.round}, next: ${match.state.currentPlayerId})\n`);
}

// Order is bob > carol > alice
act("alice", { type: "attack", target: "bob" });              // not her turn
act("bob",   { type: "attack", target: "carol" });  hp();
act("carol", { type: "ability", ability: 0, target: "alice" }); hp();
act("alice", { type: "defend" });                    hp();

// Round 2
act("bob",   { type: "attack", target: "alice" });  hp();     // Alice is defending
act("carol", { type: "ability", ability: 0, target: "alice" }); // on cooldown
act("carol", { type: "attack", target: "alice" });  hp();
act("alice", { type: "defend" });                               // on cooldown
act("alice", { type: "switch", instanceId: "intern_normal#2" }); hp();

// Round 3
act("bob",   { type: "attack", target: "alice" });  hp();

console.log(match.state.log.map((l) => `[R${l.round}] ${l.text}`).join("\n"));
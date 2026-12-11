import { loadCards } from "../deckManager.js";
import { createRng } from "../rng.js";
import {
  createMatch, selectCharacter, performAction,
  autoReplace, timeoutTurn, runAutoTurns, getActive,
} from "../gameEngine.js";

function newMatch(seed, playerCount, handSize = 5) {
  const players = Array.from({ length: playerCount }, (_, i) => ({
    id: `p${i + 1}`, name: `Player${i + 1}`,
  }));
  const match = createMatch({ cards: loadCards(), players, handSize, seed });
  for (const p of Object.values(match.state.players)) {
    selectCharacter(match, p.id, p.hand[0].instanceId);
  }
  return match;
}

// A dumb bot: mostly attacks, sometimes uses an ability or defends.
function randomTurn(match, rng) {
  const { state, templates } = match;
  const id = state.currentPlayerId;
  const card = getActive(match, id);
  const foes = Object.values(state.players).filter(
    (p) => p.id !== id && p.alive && getActive(match, p.id)?.alive
  );
  const target = rng.pick(foes).id;
  const roll = rng.next();

  if (roll < 0.25) {
    const idx = rng.int(2);
    const ab = templates[card.templateId].activeAbilities[idx];
    if (card.cooldowns[idx] === 0) {
      return performAction(match, id, {
        type: "ability", ability: idx,
        target: ab.target === "opponent" ? target : undefined,
      });
    }
  } else if (roll < 0.35) {
    const res = performAction(match, id, { type: "defend" });
    if (res.ok) return res;
  }
  return performAction(match, id, { type: "attack", target });
}

function resolveReplacements(match) {
  for (const id of [...match.state.waitingReplacement]) autoReplace(match, id);
}

// ---- Part A: full random matches ----
console.log("PART A: random full matches");
for (const players of [2, 3, 5]) {
  for (const seed of [1, 2, 3]) {
    const match = newMatch(seed, players);
    const rng = createRng(seed + 1000);
    let guard = 0;

    while (match.state.phase !== "finished" && guard++ < 5000) {
      if (match.state.phase === "replacement") resolveReplacements(match);
      else randomTurn(match, rng);
    }

    const s = match.state;
    console.log(
      `${players} players, seed ${seed}: winner=${s.winner}, rounds=${s.round}, ` +
      `phase=${s.phase}${guard >= 5000 ? "  <-- HIT GUARD" : ""}`
    );
  }
}

// ---- Part B: Player1 never acts ----
console.log("\nPART B: Player1 never acts (expect AFK, then forfeit)");
const m = newMatch(7, 3);
const rng = createRng(99);
let guard = 0;
while (m.state.phase !== "finished" && guard++ < 5000) {
  if (m.state.phase === "replacement") { resolveReplacements(m); continue; }
  if (m.state.currentPlayerId === "p1") timeoutTurn(m);
  else randomTurn(m, rng);
  runAutoTurns(m);
}
for (const l of m.state.log) {
  if (/AFK|forfeit|ran out|wins|draw/.test(l.text)) console.log(`[R${l.round}] ${l.text}`);
}
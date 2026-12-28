import { createRng } from "../game/rng.js";
import {
  createMatch, selectCharacter, performAction, replaceCharacter, getActive,
} from "../game/gameEngine.js";

export function runMatch({ cards, seed, playerCount, handSize, bot, rules }) {
  const players = Array.from({ length: playerCount }, (_, i) => ({
    id: `p${i + 1}`,
    name: `P${i + 1}`,
  }));
  const match = createMatch({ cards, players, handSize, seed, rules });
  const botRng = createRng(seed ^ 0x9e3779b9);
  const { state } = match;

  // Record what everyone was dealt before anything happens
  const dealt = {};
  for (const p of players) dealt[p.id] = state.players[p.id].hand.map((c) => c.templateId);

  const starters = {};
  for (const p of players) {
    selectCharacter(match, p.id, bot.start(match, p.id, botRng));
    starters[p.id] = getActive(match, p.id).templateId;
  }
  const order = [...state.order];

  let steps = 0;
  let turns = 0;
  let firstOut = null; // turn number when the first player was eliminated
  while (state.phase !== "finished") {
    if (++steps > 10000) throw new Error(`Match did not finish (seed ${seed})`);

    if (state.phase === "replacement") {
      for (const id of [...state.waitingReplacement]) {
        replaceCharacter(match, id, bot.replace(match, id, botRng));
      }
      continue;
    }

    const id = state.currentPlayerId;
    let res = bot.turn(match, id, botRng);

    if (!res.ok) {
      // Safety net: a bot should never submit an illegal move, but if it does, attack.
      const foe = Object.values(state.players).find(
        (p) => p.id !== id && p.alive && getActive(match, p.id)?.alive
      );
      res = performAction(match, id, { type: "attack", target: foe.id });
      if (!res.ok) throw new Error(`Bot stuck (seed ${seed}): ${res.error}`);
    }
    turns++;
    if (firstOut === null && Object.values(state.players).some((p) => !p.alive)) {
      firstOut = turns;
    }
  }

  return { seed, rounds: state.round, winner: state.winner, order, dealt, starters, log: state.log, turns, firstOut, events: match.events ?? [] };
}
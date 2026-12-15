import { addLog, addEvent, getActive } from "./gameEngine.js";
import { healCard, cardLabel } from "./effects.js";

// Runs at the start of the current player's turn.
// Cooldowns and buffs only tick for the ACTIVE card; benched cards are frozen.
export function startTurn(match) {
  const { state, templates } = match;
  const player = state.players[state.currentPlayerId];

  player.defending = false; // Defend lasts until the start of your next turn
  if (player.defendCooldown > 0) player.defendCooldown--;

  const card = getActive(match, player.id);
  if (!card) return;

  card.cooldowns = card.cooldowns.map((c) => Math.max(0, c - 1));

  for (const m of card.modifiers) {
    if (m.duration > 0) m.turnsLeft--;
  }
  card.modifiers = card.modifiers.filter((m) => m.duration === 0 || m.turnsLeft > 0);

  const passive = templates[card.templateId].passive;
  if (passive.trigger === "on_turn_start" && passive.effect.type === "heal") {
    const gained = healCard(match, card, passive.effect.amount);
    if (gained > 0) {
      addLog(match, `${player.name}'s ${cardLabel(match, card)} recovers ${gained} HP (${passive.name}).`);
      addEvent(match, { type: "heal", target: player.id, amount: gained, fx: "sparkle" });
    }
  }
}

// Moves to the next living player in the fixed order.
// A new round starts whenever we wrap past the end of the order.
export function endTurn(match) {
  const { state } = match;
  const { order } = state;
  let idx = order.indexOf(state.currentPlayerId);

  for (let n = 0; n < order.length; n++) {
    idx++;
    if (idx >= order.length) {
      idx = 0;
      state.round++;
      addLog(match, `--- Round ${state.round} ---`);
    }
    if (state.players[order[idx]].alive) {
      state.currentPlayerId = order[idx];
      startTurn(match);
      return;
    }
  }
}
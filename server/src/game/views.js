import { getActive } from "./gameEngine.js";

// What a card looks like on the wire (instance state only; the card
// definition itself is sent once in the catalog).
const cardView = (c) => ({
  instanceId: c.instanceId,
  templateId: c.templateId,
  hp: c.hp,
  maxHp: c.maxHp,
  alive: c.alive,
  cooldowns: c.cooldowns,
  modifiers: c.modifiers.map((m) => ({
    stat: m.stat,
    amount: m.amount,
    turnsLeft: m.duration === 0 ? null : m.turnsLeft, // null = permanent
  })),
});

// Public to everyone in the room. Never contains anyone's hand.
// While players are still choosing, nobody's pick is revealed.
export function publicState(match) {
  const { state } = match;
  const revealed = state.phase !== "selecting";

  return {
    phase: state.phase,
    round: state.round,
    order: state.order,
    currentPlayerId: state.currentPlayerId,
    winner: state.winner,
    waitingReplacement: state.waitingReplacement ?? [],
    players: Object.values(state.players).map((p) => {
      const active = revealed ? getActive(match, p.id) : null;
      return {
        id: p.id,
        name: p.name,
        alive: p.alive,
        afk: p.afk,
        defending: p.defending,
        defendCooldown: p.defendCooldown,
        ready: p.activeId !== null,
        cardsLeft: p.hand.filter((c) => c.alive).length,
        active: active ? cardView(active) : null,
      };
    }),
    log: state.log.slice(-30),
  };
}

// Private: sent only to the owning player.
export function handView(match, playerId) {
  const p = match.state.players[playerId];
  return { activeId: p.activeId, cards: p.hand.map(cardView) };
}
import { readFileSync } from "node:fs";
import { validateCards } from "./cardValidator.js";

export function loadCards() {
  const url = new URL("../data/cards.json", import.meta.url);
  const cards = JSON.parse(readFileSync(url, "utf8"));
  validateCards(cards);
  return cards;
}

// A card instance is one physical copy dealt into a match.
// It has its own HP, cooldowns and modifiers, so duplicates never share state.
function createInstance(template, serial) {
  return {
    instanceId: `${template.id}#${serial}`,
    templateId: template.id,
    hp: template.stats.hp,
    maxHp: template.stats.hp,
    cooldowns: template.activeAbilities.map(() => 0), // one counter per active ability
    modifiers: [],  // { stat, amount, turnsLeft } (turnsLeft 0 = permanent)
    alive: true,
  };
}

// Repeat the catalogue enough times to cover every player's hand,
// shuffle, then deal. This allows duplicates but keeps the mix even.
export function dealHands(cards, playerIds, handSize, rng) {
  const needed = playerIds.length * handSize;
  const copies = Math.ceil(needed / cards.length);

  const pool = [];
  for (let c = 0; c < copies; c++) pool.push(...cards);

  const shuffled = rng.shuffle(pool).slice(0, needed);

  const hands = {};
  let serial = 1;
  playerIds.forEach((playerId, p) => {
    hands[playerId] = shuffled
      .slice(p * handSize, (p + 1) * handSize)
      .map((template) => createInstance(template, serial++));
  });

  return hands;
}

// Fast lookup: templateId -> template
export function indexCards(cards) {
  return Object.fromEntries(cards.map((c) => [c.id, c]));
}
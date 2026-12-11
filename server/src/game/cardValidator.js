const EFFECT_TYPES = ["damage", "heal", "stat_modifier", "reflect"];
const TRIGGERS = ["always", "on_turn_start", "on_damaged", "hp_below_half"];
const STATS = ["hp", "atk", "def", "spd"];
const TARGETS = ["opponent", "self"];

export function validateCards(cards) {
  const errors = [];
  const seen = new Set();

  const checkEffect = (where, effect) => {
    if (!effect || !EFFECT_TYPES.includes(effect.type)) {
      errors.push(`${where}: unknown effect type "${effect?.type}"`);
      return;
    }
    if (effect.type === "damage" && !(effect.power > 0)) {
      errors.push(`${where}: damage needs power > 0`);
    }
    if ((effect.type === "heal" || effect.type === "reflect") && !(effect.amount > 0)) {
      errors.push(`${where}: ${effect.type} needs amount > 0`);
    }
    if (effect.type === "stat_modifier") {
      if (!STATS.includes(effect.stat)) errors.push(`${where}: bad stat "${effect.stat}"`);
      if (typeof effect.amount !== "number") errors.push(`${where}: amount must be a number`);
      if (!Number.isInteger(effect.duration) || effect.duration < 0) {
        errors.push(`${where}: duration must be an integer >= 0`);
      }
    }
  };

  for (const card of cards) {
    const id = card.id ?? "(no id)";

    if (!card.id) errors.push("A card is missing an id");
    if (seen.has(card.id)) errors.push(`${id}: duplicate card id`);
    seen.add(card.id);

    for (const s of STATS) {
      if (!(card.stats?.[s] > 0)) errors.push(`${id}: stats.${s} must be > 0`);
    }

    if (!card.passive) {
      errors.push(`${id}: missing passive`);
    } else {
      if (!TRIGGERS.includes(card.passive.trigger)) {
        errors.push(`${id}: passive has bad trigger "${card.passive.trigger}"`);
      }
      checkEffect(`${id} passive`, card.passive.effect);
    }

    if (!Array.isArray(card.activeAbilities) || card.activeAbilities.length !== 2) {
      errors.push(`${id}: must have exactly 2 active abilities`);
    } else {
      for (const ab of card.activeAbilities) {
        if (!TARGETS.includes(ab.target)) errors.push(`${id}/${ab.id}: bad target "${ab.target}"`);
        if (!Number.isInteger(ab.cooldown) || ab.cooldown < 0) {
          errors.push(`${id}/${ab.id}: cooldown must be an integer >= 0`);
        }
        checkEffect(`${id}/${ab.id}`, ab.effect);
      }
    }

    if (!card.weakness) {
      errors.push(`${id}: missing weakness`);
    } else {
      if (!TRIGGERS.includes(card.weakness.trigger)) {
        errors.push(`${id}: weakness has bad trigger "${card.weakness.trigger}"`);
      }
      checkEffect(`${id} weakness`, card.weakness.effect);
    }
  }

  if (errors.length) {
    throw new Error(`Card data is invalid:\n - ${errors.join("\n - ")}`);
  }
  return true;
}
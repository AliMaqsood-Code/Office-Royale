const EFFECT_TYPES = ["damage", "heal", "stat_modifier", "reflect"];
const TRIGGERS = ["always", "on_turn_start", "on_damaged", "hp_below_half"];
const STATS = ["hp", "atk", "def", "spd"];
const TARGETS = ["opponent", "self"];
// Visual effects an ability can ask for, by what the ability does. The names are
// implemented in client/src/fx/FxTarget.jsx.
const FX_BY_EFFECT = {
  damage: ["impact", "slash", "fire", "zap", "paper", "splash"],
  heal: ["sparkle", "steam"],
  stat_modifier: ["boost"],
  reflect: [],
};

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

  const groups = new Set(cards.map((c) => c.characterGroupId).filter(Boolean));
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
        if (ab.fx !== undefined) {
          const allowed = FX_BY_EFFECT[ab.effect?.type] ?? [];
          if (!allowed.includes(ab.fx)) {
            errors.push(
              `${id}/${ab.id}: fx "${ab.fx}" is not available for a ${ab.effect?.type} ability (use: ${allowed.join(", ") || "none"})`
            );
          }
        }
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

    // ---- optional display fields ----
    if (card.cost !== undefined && !(Number.isInteger(card.cost) && card.cost >= 0 && card.cost <= 9)) {
      errors.push(`${id}: cost must be a whole number from 0 to 9`);
    }
    for (const key of ["quote", "role"]) {
      if (card[key] !== undefined && (typeof card[key] !== "string" || card[key].length > 120)) {
        errors.push(`${id}: ${key} must be text (max 120 characters)`);
      }
    }
    if (card.attributes !== undefined) {
      if (!Array.isArray(card.attributes) || card.attributes.length > 3) {
        errors.push(`${id}: attributes must be a list of at most 3`);
      } else {
        for (const a of card.attributes) {
          const okName = typeof a?.name === "string" && a.name.length > 0 && a.name.length <= 24;
          const okValue = typeof a?.value === "number" && a.value >= 0 && a.value <= 10;
          if (!okName || !okValue) {
            errors.push(`${id}: each attribute needs a name (1-24 characters) and a value from 0 to 10`);
          }
        }
      }
    }

    // ---- synergy ----
    if (card.synergy !== undefined) {
      const s = card.synergy;
      const e = s?.effect;
      if (!groups.has(s?.with)) {
        errors.push(`${id}: synergy.with must be an existing characterGroupId`);
      }
      if (typeof s?.description !== "string" || !s.description) {
        errors.push(`${id}: synergy needs a description`);
      }
      if (
        e?.type !== "stat_modifier" ||
        !["atk", "def", "spd"].includes(e.stat) ||
        typeof e.amount !== "number" ||
        e.amount === 0
      ) {
        errors.push(`${id}: synergy effect must be a stat_modifier on atk, def or spd with a non-zero amount`);
      }
    }
  }

  if (errors.length) {
    throw new Error(`Card data is invalid:\n - ${errors.join("\n - ")}`);
  }
  return true;
}
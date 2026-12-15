import { addLog, addEvent, getActive } from "./gameEngine.js";
import { getStat } from "./stats.js";

export function cardLabel(match, card) {
  const t = match.templates[card.templateId];
  return t.form === "Normal" ? t.name : `${t.name} (${t.form})`;
}

const who = (match, playerId) => match.state.players[playerId].name;

// Extra damage that grows every round after sudden death starts.
// It is added AFTER defense, so Defend can't be used to stall it out.
function suddenDeathBonus(match) {
  const { startRound, bonusDamagePerRound } = match.rules.suddenDeath;
  const { round } = match.state;
  if (round < startRound) return 0;
  return (round - startRound + 1) * bonusDamagePerRound;
}

export function calcDamage(match, attacker, defender, defenderPlayer, power = 1) {
  const { rules } = match;
  const atk = getStat(match, attacker, "atk");
  const def = getStat(match, defender, "def");
  const mult = rules.damageMultiplier ?? 1;

  let base;
  if (rules.defenseK) {
    base = atk * power * (rules.defenseK / (rules.defenseK + def)) * mult;
  } else {
    base = (Math.round(atk * power) - def) * mult; // old behaviour
  }

  let dmg = Math.max(rules.minDamage, Math.round(base));
  if (defenderPlayer.defending) {
    dmg = Math.max(rules.minDamage, Math.floor(dmg * rules.defend.damageMultiplier));
  }
  return dmg + suddenDeathBonus(match);
}

export function healCard(match, card, amount) {
  const before = card.hp;
  card.hp = Math.min(card.maxHp, card.hp + amount);
  return card.hp - before; // how much was actually healed
}

// Lowers HP. If the card hits 0 it is defeated and its owner is queued for a replacement.
export function damageCard(match, playerId, card, amount) {
  card.hp = Math.max(0, card.hp - amount);
  if (card.hp > 0) return;

  card.alive = false;
  addLog(match, `${who(match, playerId)}'s ${cardLabel(match, card)} was defeated!`);
  addEvent(match, {
    type: "defeated",
    target: playerId,
    playerName: who(match, playerId),
    cardName: match.templates[card.templateId].name,
  });

  const pending = (match.state.pendingReplacements ??= []);
  if (!pending.includes(playerId)) pending.push(playerId);
}

// One attack from attacker's active card onto target's active card.
export function strike(match, attackerId, targetId, power, label, fx = "impact") {
  const attacker = getActive(match, attackerId);
  const target = getActive(match, targetId);
  const targetPlayer = match.state.players[targetId];

  const dmg = calcDamage(match, attacker, target, targetPlayer, power);
  addLog(
    match,
    `${who(match, attackerId)}'s ${cardLabel(match, attacker)} used ${label} on ` +
      `${who(match, targetId)}'s ${cardLabel(match, target)} for ${dmg} damage.`
  );
  addEvent(match, { type: "damage", source: attackerId, target: targetId, amount: dmg, fx });
  damageCard(match, targetId, target, dmg);

  // "on_damaged" passives
  const passive = match.templates[target.templateId].passive;
  if (passive.trigger !== "on_damaged") return;
  const e = passive.effect;

  if (e.type === "reflect") {
    addLog(match, `${passive.name} reflects ${e.amount} damage back at ${who(match, attackerId)}!`);
    addEvent(match, { type: "damage", source: targetId, target: attackerId, amount: e.amount, fx: "reflect" });
    damageCard(match, attackerId, attacker, e.amount);
  } else if (e.type === "heal" && target.alive) {
    const gained = healCard(match, target, e.amount);
    if (gained > 0) {
      addLog(match, `${passive.name}: ${cardLabel(match, target)} recovers ${gained} HP.`);
      addEvent(match, { type: "heal", target: targetId, amount: gained, fx: "sparkle" });
    }
  }
}

// Resolves an active ability's effect (the move itself is validated by the engine).
export function useAbility(match, playerId, ability, targetId) {
  const card = getActive(match, playerId);
  const e = ability.effect;
  const name = `${who(match, playerId)}'s ${cardLabel(match, card)}`;

  addEvent(match, { type: "action", actor: playerId, name: ability.name });

  if (e.type === "damage") {
    strike(match, playerId, targetId, e.power, ability.name, ability.fx ?? "slash");
  } else if (e.type === "heal") {
    const gained = healCard(match, card, e.amount);
    addLog(match, `${name} used ${ability.name} and recovered ${gained} HP.`);
    addEvent(match, { type: "heal", target: playerId, amount: gained, fx: ability.fx ?? "sparkle" });
  } else if (e.type === "stat_modifier") {
    card.modifiers.push({
      stat: e.stat,
      amount: e.amount,
      duration: e.duration, // 0 = permanent
      turnsLeft: e.duration,
    });
    const sign = e.amount > 0 ? "+" : "";
    const span = e.duration > 0 ? ` for ${e.duration} turns` : "";
    addLog(match, `${name} used ${ability.name}: ${e.stat.toUpperCase()} ${sign}${e.amount}${span}.`);
    addEvent(match, { type: "buff", target: playerId, stat: e.stat, amount: e.amount });
  }
}
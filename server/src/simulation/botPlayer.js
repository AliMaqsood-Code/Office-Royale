import { performAction, getActive } from "../game/gameEngine.js";

function foesOf(match, id) {
  return Object.values(match.state.players).filter(
    (p) => p.id !== id && p.alive && getActive(match, p.id)?.alive
  );
}

function livingCards(match, id) {
  return match.state.players[id].hand.filter((c) => c.alive);
}

// Mostly attacks, sometimes uses an ability or defends.
const randomBot = {
  name: "random",
  start: (match, id, rng) => rng.pick(match.state.players[id].hand).instanceId,
  replace: (match, id, rng) => rng.pick(livingCards(match, id)).instanceId,
  turn(match, id, rng) {
    const card = getActive(match, id);
    const target = rng.pick(foesOf(match, id)).id;
    const roll = rng.next();

    if (roll < 0.25) {
      const idx = rng.int(2);
      if (card.cooldowns[idx] === 0) {
        return performAction(match, id, { type: "ability", ability: idx, target });
      }
    } else if (roll < 0.35) {
      const res = performAction(match, id, { type: "defend" });
      if (res.ok) return res;
    }
    return performAction(match, id, { type: "attack", target });
  },
};

// Sensible play: focus the weakest foe, heal when hurt, retreat when low,
// use the strongest ready damage ability, defend occasionally.
const smartBot = {
  name: "smart",

  start(match, id) {
    const score = (c) => {
      const t = match.templates[c.templateId].stats;
      return t.hp + 3 * t.atk + 3 * t.def;
    };
    const hand = match.state.players[id].hand;
    return hand.reduce((best, c) => (score(c) > score(best) ? c : best)).instanceId;
  },

  replace(match, id) {
    return livingCards(match, id).reduce((best, c) => (c.hp > best.hp ? c : best)).instanceId;
  },

  turn(match, id, rng) {
    const player = match.state.players[id];
    const card = getActive(match, id);
    const abilities = match.templates[card.templateId].activeAbilities;
    const ready = (i) => card.cooldowns[i] === 0;
    const hpRatio = card.hp / card.maxHp;

    const foes = foesOf(match, id);
    const target = this.randomTarget
      ? rng.pick(foes).id
      : rng.shuffle(foes).sort(
          (a, b) => getActive(match, a.id).hp - getActive(match, b.id).hp
        )[0].id;

    // 1. Retreat when badly hurt and a healthy card is waiting on the bench
    if (hpRatio < 0.35) {
      const bench = livingCards(match, id)
        .filter((c) => c.instanceId !== card.instanceId && c.hp / c.maxHp > 0.6)
        .sort((a, b) => b.hp - a.hp);
      if (bench.length) {
        return performAction(match, id, { type: "switch", instanceId: bench[0].instanceId });
      }
    }

    // 2. Heal when hurt
    const healIdx = abilities.findIndex((a, i) => a.effect.type === "heal" && ready(i));
    if (healIdx >= 0 && hpRatio < 0.6) {
      return performAction(match, id, { type: "ability", ability: healIdx, target });
    }

    // 3. Strongest ready damage ability
    let best = -1;
    let bestPower = 0;
    abilities.forEach((a, i) => {
      if (a.effect.type === "damage" && ready(i) && a.effect.power > bestPower) {
        best = i;
        bestPower = a.effect.power;
      }
    });
    if (best >= 0) return performAction(match, id, { type: "ability", ability: best, target });

    // 4. Buff sometimes
    const buffIdx = abilities.findIndex((a, i) => a.effect.type === "stat_modifier" && ready(i));
    if (buffIdx >= 0 && rng.next() < 0.5) {
      return performAction(match, id, { type: "ability", ability: buffIdx, target });
    }

    // 5. Defend sometimes when hurt
    if (player.defendCooldown === 0 && hpRatio < 0.5 && rng.next() < 0.5) {
      return performAction(match, id, { type: "defend" });
    }

    return performAction(match, id, { type: "attack", target });
  },
};

const mixedBot = {
  ...smartBot,
  name: "smart-random-pick",
  start: randomBot.start,
  replace: randomBot.replace,
};

// Smart turn logic, but random starter, replacement and target choices.
const fairBot = {
  ...smartBot,
  name: "smart-random-all",
  start: randomBot.start,
  replace: randomBot.replace,
  randomTarget: true,
};

export const bots = { random: randomBot, smart: smartBot, mixed: mixedBot, fair: fairBot };
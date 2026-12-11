// All tunable numbers live here so balance changes never touch engine logic.
export const RULES = {
  players: { min: 2, max: 5 },
  handSizes: [3, 4, 5],

  turnTimerMs: 30_000,
  replacementTimerMs: 20_000,

  minDamage: 1,
  damageMultiplier: 4, // scales all damage; the main pacing knob
  defenseK: 30,        // damage = ATK * power * K / (K + DEF); null = old ATK - DEF formula

  defend: {
    damageMultiplier: 0.5, // incoming damage is halved
    cooldown: 2,           // turns before Defend can be used again
  },

  // AFK / forfeit
  afkAfterTimeouts: 3,       // mark AFK after this many consecutive timeouts
  forfeitAfterTimeouts: 5,   // eliminate after this many consecutive timeouts

  // Keeps matches from dragging on. Tune with bot simulations.
  suddenDeath: {
    startRound: 20,
    bonusDamagePerRound: 2,
  },
};
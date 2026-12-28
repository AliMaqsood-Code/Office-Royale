import { RULES } from "../config/gameRules.js";
import { createRng } from "./rng.js";
import { dealHands, indexCards } from "./deckManager.js";
import { getStat } from "./stats.js";
import { startTurn, endTurn } from "./turnManager.js";
import { strike, useAbility } from "./effects.js";

const ok = (extra = {}) => ({ ok: true, ...extra });
const fail = (error) => ({ ok: false, error });

export function createMatch({ cards, players, handSize, seed, rules = RULES }) {
  if (players.length < rules.players.min || players.length > rules.players.max) {
    throw new Error(`Need ${rules.players.min}-${rules.players.max} players`);
  }
  if (!rules.handSizes.includes(handSize)) {
    throw new Error(`Hand size must be one of ${rules.handSizes.join(", ")}`);
  }

  const rng = createRng(seed);
  const hands = dealHands(cards, players.map((p) => p.id), handSize, rng);

  const state = {
    phase: "selecting", // selecting -> turn <-> replacement -> finished
    round: 0,
    order: [],
    currentPlayerId: null,
    winner: null, // player id, or "draw" when the match ends in a draw
    log: [],
    players: Object.fromEntries(
      players.map((p) => [
        p.id,
        {
          id: p.id,
          name: p.name,
          hand: hands[p.id],
          activeId: null,
          alive: true,
          defending: false,
          defendCooldown: 0,
          timeouts: 0, // consecutive turn timeouts
          afk: false,
        },
      ])
    ),
  };

  return { rules, rng, templates: indexCards(cards), state };
}

export function addLog(match, text) {
  match.state.log.push({ round: match.state.round, text });
}

// Events describe what just happened in a form the browser can animate. The server
// sends them to the room after each change (see gameHandlers.js).
export function addEvent(match, event) {
  match.eventSeq = (match.eventSeq ?? 0) + 1;
  (match.events ??= []).push({ seq: match.eventSeq, ...event });
}

// Hands over everything that happened since the last call.
export function drainEvents(match) {
  return match.events?.splice(0) ?? [];
}

export function getActive(match, playerId) {
  const p = match.state.players[playerId];
  return p.hand.find((c) => c.instanceId === p.activeId) ?? null;
}

// ---- Starting character selection ----

export function selectCharacter(match, playerId, instanceId) {
  const { state } = match;
  if (state.phase !== "selecting") return fail("Selection is over");

  const player = state.players[playerId];
  if (!player) return fail("Unknown player");
  if (!player.alive) return fail("You are eliminated");

  const card = player.hand.find((c) => c.instanceId === instanceId);
  if (!card) return fail("That card is not in your hand");

  player.activeId = instanceId;

  const everyoneReady = Object.values(state.players).filter((p) => p.alive).every((p) => p.activeId);
  if (everyoneReady) startBattle(match);

  return ok({ started: everyoneReady });
}

function startBattle(match) {
  const { state, templates, rng } = match;
  const ids = Object.keys(state.players).filter((id) => state.players[id].alive);

  // Shuffle first so SPD ties are broken randomly (sort is stable),
  // then sort by the SPD of each player's chosen starting character.
  const spdOf = (id) => getStat(match, getActive(match, id), "spd");
  state.order = rng.shuffle(ids).sort((a, b) => spdOf(b) - spdOf(a));

  state.phase = "turn";
  state.round = 1;
  state.currentPlayerId = state.order[0];

  const names = state.order.map((id) => state.players[id].name).join(" > ");
  addLog(match, `Battle starts! Turn order: ${names}`);
  startTurn(match);
}

// ---- Turn actions ----

function checkTarget(match, playerId, targetId) {
  const target = match.state.players[targetId];
  if (!target) return "Unknown target";
  if (targetId === playerId) return "You can't target yourself";
  if (!target.alive) return "That player is eliminated";
  if (!getActive(match, targetId)?.alive) return "That player has no active character";
  return null;
}

const turns = (n) => `${n} turn${n > 1 ? "s" : ""}`;

export function performAction(match, playerId, action) {
  const { state, templates, rules } = match;

  if (state.phase !== "turn") return fail("No turn in progress");
  if (state.currentPlayerId !== playerId) return fail("It's not your turn");

  const player = state.players[playerId];
  const card = getActive(match, playerId);
  if (!player.alive || !card?.alive) return fail("You have no active character");

  switch (action?.type) {
    case "attack": {
      const err = checkTarget(match, playerId, action.target);
      if (err) return fail(err);
      strike(match, playerId, action.target, 1, "Basic Attack");
      break;
    }

    case "ability": {
      const idx = action.ability;
      const ability = templates[card.templateId].activeAbilities[idx];
      if (!ability) return fail("Unknown ability");
      if (card.cooldowns[idx] > 0) {
        return fail(`${ability.name} is on cooldown (ready in ${turns(card.cooldowns[idx])})`);
      }
      if (ability.target === "opponent") {
        const err = checkTarget(match, playerId, action.target);
        if (err) return fail(err);
      }
      // cooldown N means "unusable for N of your turns" (ticks at your turn start)
      card.cooldowns[idx] = ability.cooldown > 0 ? ability.cooldown + 1 : 0;
      useAbility(match, playerId, ability, action.target);
      break;
    }

    case "defend": {
      if (player.defendCooldown > 0) {
        return fail(`Defend is on cooldown (ready in ${turns(player.defendCooldown)})`);
      }
      player.defending = true;
      player.defendCooldown = rules.defend.cooldown + 1;
      addLog(match, `${player.name} braces for impact (Defend).`);
      addEvent(match, { type: "defend", actor: playerId });
      break;
    }

    case "switch": {
      const next = player.hand.find((c) => c.instanceId === action.instanceId);
      if (!next) return fail("That card is not in your hand");
      if (!next.alive) return fail("That character is defeated");
      if (next.instanceId === player.activeId) return fail("That character is already active");
      player.activeId = next.instanceId;
      addLog(match, `${player.name} switches in ${templates[next.templateId].name} (${next.hp}/${next.maxHp} HP).`);
      addEvent(match, { type: "switch", actor: playerId, card: templates[next.templateId].name });
      break;
    }

    default:
      return fail("Unknown action");
  }

  // A manual action clears the AFK / timeout streak (used in step 4c)
  player.timeouts = 0;
  player.afk = false;

  afterAction(match);
  return ok();
}

// ---- Aftermath: eliminations, replacements, winner ----

function eliminate(match, playerId, message, reason = "defeated") {
  const player = match.state.players[playerId];
  if (!player.alive) return;
  player.alive = false;
  (match.state.eliminated ??= []).push(playerId); // remembered for the final standings
  player.hand.forEach((c) => (c.alive = false)); // matters for forfeits
  addLog(match, message);

  // Losing the last fighter is shown as part of the K.O. Leaving or timing out gets its own event.
  const lastKo =
    reason === "defeated"
      ? [...(match.events ?? [])].reverse().find((e) => e.type === "defeated" && e.target === playerId)
      : null;
  if (lastKo) lastKo.out = true;
  else addEvent(match, { type: "eliminated", target: playerId, playerName: player.name, reason });
}

// Returns true if the match is over.
function checkWinner(match) {
  const { state } = match;
  const alive = Object.values(state.players).filter((p) => p.alive);
  if (alive.length > 1) return false;

  state.phase = "finished";
  state.winner = alive.length === 1 ? alive[0].id : "draw";
  addLog(
    match,
    alive.length === 1
      ? `${alive[0].name} wins the match!`
      : "Everyone fell at once. The match is a draw!"
  );
  return true;
}

// Called after every resolved action (manual or automatic).
// Order matters: eliminations first, then winner check, then replacements.
function afterAction(match) {
  const { state } = match;
  const pending = state.pendingReplacements ?? [];
  state.pendingReplacements = [];

  const waiting = [];
  for (const id of pending) {
    const p = state.players[id];
    if (!p.alive) continue;
    if (p.hand.some((c) => c.alive)) {
      waiting.push(id);
    } else {
      eliminate(match, id, `${p.name} has no characters left and is eliminated!`);
    }
  }

  if (checkWinner(match)) return;

  if (waiting.length === 0) {
    endTurn(match);
    return;
  }

  // Replacement phase: the turn only moves on once everyone has chosen.
  state.phase = "replacement";
  state.waitingReplacement = waiting;

  // AFK players never make the table wait.
  for (const id of [...waiting]) {
    if (state.players[id].afk) autoReplace(match, id);
  }
}

export function replaceCharacter(match, playerId, instanceId) {
  const { state, templates } = match;
  if (state.phase !== "replacement") return fail("No replacement in progress");
  if (!state.waitingReplacement.includes(playerId)) {
    return fail("You don't need to replace a character");
  }

  const player = state.players[playerId];
  const card = player.hand.find((c) => c.instanceId === instanceId);
  if (!card) return fail("That card is not in your hand");
  if (!card.alive) return fail("That character is defeated");

  player.activeId = card.instanceId;
  addLog(match, `${player.name} sends in ${templates[card.templateId].name} (${card.hp}/${card.maxHp} HP).`);
  addEvent(match, { type: "switch", actor: playerId, card: templates[card.templateId].name });

  state.waitingReplacement = state.waitingReplacement.filter((id) => id !== playerId);
  if (state.waitingReplacement.length === 0) {
    state.phase = "turn";
    endTurn(match); // the turn that caused the knockout is now finally over
  }
  return ok();
}

// Used when the 20s replacement timer runs out (and for AFK players).
export function autoReplace(match, playerId) {
  const options = match.state.players[playerId].hand.filter((c) => c.alive);
  const pick = match.rng.pick(options);
  return replaceCharacter(match, playerId, pick.instanceId);
}

// ---- Timeouts, AFK and forfeit ----

// Called by the server when the 30s turn timer runs out.
export function timeoutTurn(match, { countTowardAfk = true } = {}) {
  const { state, rules } = match;
  if (state.phase !== "turn") return fail("No turn in progress");

  const player = state.players[state.currentPlayerId];
  if (countTowardAfk) player.timeouts++;

  // Too many in a row: forfeit instead of auto-attacking again.
  if (player.timeouts >= rules.forfeitAfterTimeouts) {
    eliminate(match, player.id, `${player.name} timed out too many times and forfeits!`, "timeouts");
    if (!checkWinner(match)) endTurn(match);
    return ok({ forfeited: true });
  }

  if (player.timeouts >= rules.afkAfterTimeouts && !player.afk) {
    player.afk = true;
    addLog(match, `${player.name} is now AFK.`);
  }

  const targets = Object.values(state.players).filter(
    (p) => p.id !== player.id && p.alive && getActive(match, p.id)?.alive
  );
  addEvent(match, { type: "timeout", actor: player.id });
  strike(match, player.id, match.rng.pick(targets).id, 1, "Basic Attack (auto)");

  afterAction(match);
  return ok();
}

// AFK players' turns resolve instantly instead of waiting out the timer.
// The server should call this after every action, timeout, or replacement.
export function runAutoTurns(match) {
  while (
    match.state.phase === "turn" &&
    match.state.players[match.state.currentPlayerId].afk
  ) {
    timeoutTurn(match);
  }
}

// ---- Leaving for good / coming back ----

// Removes a player whose reconnect window ran out.
export function forfeitPlayer(match, playerId) {
  const { state } = match;
  const player = state.players[playerId];
  if (!player?.alive || state.phase === "finished") return fail("Nothing to forfeit");

  const wasCurrent = state.currentPlayerId === playerId;
  eliminate(match, playerId, `${player.name} left the match and forfeits!`, "left");
  if (checkWinner(match)) return ok();

  if (state.phase === "selecting") {
    const stillChoosing = Object.values(state.players).some((p) => p.alive && !p.activeId);
    if (!stillChoosing) startBattle(match);
  } else if (state.phase === "replacement") {
    state.waitingReplacement = state.waitingReplacement.filter((id) => id !== playerId);
    if (state.waitingReplacement.length === 0) {
      state.phase = "turn";
      endTurn(match);
    }
  } else if (state.phase === "turn" && wasCurrent) {
    endTurn(match);
  }
  return ok();
}

// A returning player gets full control back.
export function playerReturned(match, playerId) {
  const p = match.state.players[playerId];
  if (!p) return;
  p.timeouts = 0;
  if (p.afk) {
    p.afk = false;
    addLog(match, `${p.name} is back.`);
  }
}
import { loadCards } from "../src/game/deckManager.js";
import { createMatch } from "../src/game/gameEngine.js";
import { getStat } from "../src/game/stats.js";

const match = createMatch({
  cards: loadCards(),
  players: [{ id: "p1", name: "P1" }, { id: "p2", name: "P2" }],
  handSize: 3,
  seed: 1,
});
const { templates } = match;

// Build hand cards by hand so the test is predictable.
const mk = (templateId, n) => ({
  instanceId: `${templateId}#t${n}`,
  templateId,
  hp: templates[templateId].stats.hp,
  maxHp: templates[templateId].stats.hp,
  cooldowns: [0, 0],
  modifiers: [],
  alive: true,
});

const dev = mk("dev_normal", 1);
const qa = mk("qa_normal", 2);
const intern = mk("intern_normal", 3);
const hand = match.state.players.p1.hand;

const show = (label, got, expect) =>
  console.log(`${label.padEnd(40)} ${got}  (expect ${expect}) ${got === expect ? "OK" : "WRONG"}`);

hand.splice(0, hand.length, dev, qa, intern);
show("Dev ATK, QA on the bench", getStat(match, dev, "atk"), 17);
show("QA DEF, Dev alive", getStat(match, qa, "def"), 11);

qa.alive = false;
show("Dev ATK, QA defeated", getStat(match, dev, "atk"), 15);
qa.alive = true;

hand.splice(0, hand.length, dev, intern);
show("Dev ATK, no QA in hand", getStat(match, dev, "atk"), 15);

hand.splice(0, hand.length, dev, qa);
match.rules.synergyEnabled = false;
show("Dev ATK, QA in hand but synergy off", getStat(match, dev, "atk"), 15);
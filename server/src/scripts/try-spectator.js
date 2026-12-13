import { io } from "socket.io-client";

const URL = "http://localhost:3001";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const say = (msg) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${msg}`);

function client(label, { bot = false } = {}) {
  const s = io(URL, { transports: ["websocket"] });
  const c = {
    s, label, id: null, code: null, hand: null, startHand: null, handEvents: 0,
    states: [], finished: null, holdSelect: bot, selected: false, lastKey: null,
  };
  c.finishedP = new Promise((resolve) => (c.resolveFinished = resolve));

  const act = (st) => {
    if (!st || !bot || !c.hand) return;
    if (st.phase === "selecting") {
      if (!c.holdSelect && !c.selected) {
        c.selected = true;
        s.emit("game:selectCharacter", { instanceId: c.hand.cards[0].instanceId });
      }
    } else if (st.phase === "replacement") {
      if (st.waitingReplacement.includes(c.id)) {
        const key = `rep:${st.round}:${st.currentPlayerId}`;
        if (key !== c.lastKey) {
          c.lastKey = key;
          s.emit("game:replaceCharacter", { instanceId: c.hand.cards.find((x) => x.alive).instanceId });
        }
      }
    } else if (st.phase === "turn" && st.currentPlayerId === c.id) {
      const foe = st.players.find((p) => p.id !== c.id && p.alive && p.active?.alive);
      const key = `turn:${st.round}`;
      if (foe && key !== c.lastKey) {
        c.lastKey = key;
        s.emit("game:action", { type: "attack", target: foe.id });
      }
    }
  };
  c.act = () => act(c.states.at(-1));

  s.on("connect_error", (e) => say(`[${label}] CANNOT CONNECT: ${e.message}`));
  s.on("room:error", (d) => say(`[${label}] ERROR: ${d.error}`));
  s.on("room:created", (d) => { c.id = d.playerId; c.code = d.room.code; });
  s.on("room:joined", (d) => { c.id = d.playerId; });
  s.on("room:spectating", (d) => say(`[${label}] is spectating room ${d.room.code}`));
  s.on("game:started", (d) => say(`[${label}] received the card catalog (${Object.keys(d.catalog).length} cards)`));
  s.on("game:hand", (h) => {
    c.hand = h;
    c.handEvents++;
    if (h.activeId && !c.startHand) c.startHand = h;
  });
  s.on("game:state", (st) => { c.states.push(st); act(st); });
  s.on("game:finished", (d) => { c.finished = d; c.resolveFinished(d); });
  return c;
}

const alice = client("Alice", { bot: true });
const bob = client("Bob", { bot: true });

alice.s.emit("room:create", { name: "Alice" });
await wait(300);
const code = alice.code;
bob.s.emit("room:join", { code, name: "Bob" });
await wait(300);
bob.s.emit("room:setReady", { ready: true });
await wait(200);
alice.s.emit("room:updateSettings", { handSize: 3 });
await wait(200);
alice.s.emit("game:start");
await wait(300);

console.log("\n-- Sam joins while the players are still choosing");
const sam = client("Sam");
sam.s.emit("room:join", { code, name: "Sam" });
await wait(400);
const snap = sam.states.at(-1);
say(
  `Sam sees: phase=${snap.phase} | ` +
    snap.players.map((p) => `${p.name} ready=${p.ready} card=${p.active ? "REVEALED" : "hidden"}`).join(" | ")
);

console.log("\n-- Sam tries to play, and an impostor tries Bob's name");
sam.s.emit("game:action", { type: "attack", target: alice.id });
sam.s.emit("game:selectCharacter", { instanceId: "dev_normal#1" });
sam.s.emit("game:start");
sam.s.emit("room:updateSettings", { handSize: 5 });
const imposter = client("Imposter");
imposter.s.emit("room:join", { code, name: "bob" });
await wait(400);

console.log("\n-- The players pick and the battle runs");
alice.holdSelect = false; alice.act();
bob.holdSelect = false; bob.act();

const done = await Promise.race([
  Promise.all([alice.finishedP, sam.finishedP]),
  wait(60_000).then(() => null),
]);
if (!done) {
  console.log("TIMED OUT: the match never finished");
  process.exit(1);
}
const [aliceRes, samRes] = done;

console.log("\n-- Checks");
say(`Sam received ${sam.handEvents} private hands (should be 0)`);
say(`Sam saw ${sam.states.length} state updates; same winner as Alice's view: ${aliceRes.winner === samRes.winner}`);

const firstTurn = sam.states.find((st) => st.phase === "turn");
const hidden = [alice, bob].flatMap((c) =>
  c.startHand.cards.filter((x) => x.instanceId !== c.startHand.activeId).map((x) => x.instanceId)
);
const json = JSON.stringify(firstTurn);
const leaked = hidden.filter((id) => json.includes(`"${id}"`));
say(`Bench cards held by Alice and Bob: ${hidden.length}; leaked to Sam: ${leaked.length === 0 ? "none" : leaked.join(", ")}`);

console.log("\n-- A late spectator joins the finished room");
const late = client("Late");
late.s.emit("room:join", { code, name: "Late" });
await wait(500);
say(`Late got the final result immediately: ${Boolean(late.finished)}`);

[alice, bob, sam, imposter, late].forEach((c) => c.s.close());
import { io } from "socket.io-client";

const URL = "http://localhost:3001";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const say = (msg) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${msg}`);

// One "person": keeps their identity across reconnects.
function person(name, opts = {}) {
  const me = { name, id: null, token: null, code: null, opts, printed: new Set(), dropped: false };
  me.finished = new Promise((resolve) => (me.resolveFinished = resolve));
  return me;
}

function connect(me) {
  const s = io(URL, { transports: ["websocket"] });
  const { name, opts } = me;
  let hand = null;
  let selected = false;
  let lastKey = null;

  const onId = (d) => {
    me.id = d.playerId;
    if (d.token) me.token = d.token;
    me.code = d.room.code;
  };
  s.on("connect_error", (e) => say(`[${name}] CANNOT CONNECT: ${e.message}`));
  s.on("room:created", onId);
  s.on("room:joined", onId);
  s.on("room:reconnected", (d) => { onId(d); say(`[${name}] reconnected`); });
  s.on("room:error", (d) => say(`[${name}] ERROR: ${d.error}`));
  s.on("game:hand", (h) => (hand = h));
  s.on("game:finished", (d) => me.resolveFinished(d));

  s.on("game:state", (st) => {
    if (opts.watchLog) {
      for (const l of st.log) {
        const key = `${l.round}|${l.text}`;
        if (me.printed.has(key)) continue;
        me.printed.add(key);
        if (/ran out of time|AFK|is back|forfeit|wins|draw/.test(l.text)) say(`    ${l.text}`);
      }
    }
    if (!hand) return;

    if (st.phase === "selecting") {
      if (!selected) {
        selected = true;
        s.emit("game:selectCharacter", { instanceId: hand.cards[0].instanceId });
      }
      return;
    }

    if (opts.dropOnBattle && st.phase === "turn" && !me.dropped) {
      me.dropped = true;
      say(`[${name}] connection drops`);
      s.disconnect();
      return;
    }
    if (opts.passive) return;

    if (st.phase === "replacement") {
      if (st.waitingReplacement.includes(me.id)) {
        const key = `rep:${st.round}:${st.currentPlayerId}`;
        if (key !== lastKey) {
          lastKey = key;
          s.emit("game:replaceCharacter", { instanceId: hand.cards.find((c) => c.alive).instanceId });
        }
      }
      return;
    }

    if (st.phase === "turn" && st.currentPlayerId === me.id) {
      const foe = st.players.find((p) => p.id !== me.id && p.alive && p.active?.alive);
      const key = `turn:${st.round}`;
      if (foe && key !== lastKey) {
        lastKey = key;
        s.emit("game:action", { type: "attack", target: foe.id });
      }
    }
  });
  return s;
}

async function startRoom(a, b) {
  const sa = connect(a);
  const sb = connect(b);
  sa.emit("room:create", { name: a.name });
  await wait(300);
  sb.emit("room:join", { code: a.code, name: b.name });
  await wait(300);
  sb.emit("room:setReady", { ready: true });
  await wait(200);
  sa.emit("room:updateSettings", { handSize: 3 });
  await wait(300);
  sa.emit("game:start");
  return [sa, sb];
}

const sockets = [];

// ---------- Scenario 1: Bob drops and comes back in time ----------
console.log("=== Scenario 1: Bob drops, comes back after ~1.8s ===");
const alice1 = person("Alice", { watchLog: true });
const bob1 = person("Bob", { dropOnBattle: true });
sockets.push(...(await startRoom(alice1, bob1)));

while (!bob1.dropped) await wait(50);
await wait(1800);
const bobBack = connect(bob1);
sockets.push(bobBack);
bobBack.emit("room:reconnect", { code: bob1.code, token: bob1.token });

const r1 = await Promise.race([alice1.finished, wait(20_000).then(() => null)]);
if (r1) for (const l of r1.log) say(`    [R${l.round}] ${l.text}`);
say(r1 ? `Scenario 1 finished. Winner: ${r1.winnerName ?? r1.winner}` : "Scenario 1 TIMED OUT");

// ---------- Scenario 2: Bob drops and never returns ----------
console.log("\n=== Scenario 2: Bob drops for good (Alice does nothing) ===");
const alice2 = person("Alice", { passive: true, watchLog: true });
const bob2 = person("Bob", { dropOnBattle: true });
sockets.push(...(await startRoom(alice2, bob2)));

const r2 = await Promise.race([alice2.finished, wait(25_000).then(() => null)]);
say(r2 ? `Scenario 2 finished. Winner: ${r2.winnerName ?? r2.winner}` : "Scenario 2 TIMED OUT");

// ---------- Scenario 3: wrong token ----------
console.log("\n=== Scenario 3: someone tries a wrong token ===");
const intruder = connect(person("Intruder"));
sockets.push(intruder);
intruder.emit("room:reconnect", { code: bob1.code, token: "not-a-real-token" });
await wait(500);

sockets.forEach((s) => s.close());
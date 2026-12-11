import { io } from "socket.io-client";

const URL = "http://localhost:3001";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const show = (room) =>
  `${room.code} | ` +
  room.players.map((p) => p.name + (p.id === room.hostId ? "*" : "")).join(", ") +
  ` | hand ${room.settings.handSize}`;

function client(label) {
  const s = io(URL, { transports: ["websocket"] });
  for (const ev of ["room:created", "room:joined", "room:updated", "room:error"]) {
    s.on(ev, (d) => console.log(`[${label}] ${ev.padEnd(13)} ${d.room ? show(d.room) : d.error}`));
  }
  return s;
}

const alice = client("Alice");
const bob = client("Bob");
const carol = client("Carol");

let code;
alice.on("room:created", (d) => (code = d.room.code));

alice.emit("room:create", { name: "   Alice  " });
await wait(300);
bob.emit("room:join", { code: code.toLowerCase(), name: "Bob" }); // lowercase code still works
await wait(300);

console.log("\n-- Bob (not host) tries to change settings");
bob.emit("room:updateSettings", { handSize: 5 });
await wait(300);
console.log("\n-- Alice sets hand 5, then an invalid 9");
alice.emit("room:updateSettings", { handSize: 5 });
await wait(300);
alice.emit("room:updateSettings", { handSize: 9 });
await wait(300);

console.log("\n-- Bob tries to join again while already in the room");
bob.emit("room:join", { code, name: "Bob2" });
await wait(300);

console.log("\n-- Carol uses a wrong code, then a taken name");
carol.emit("room:join", { code: "ZZZZZZ", name: "Carol" });
await wait(300);
carol.emit("room:join", { code, name: "bob" });
await wait(300);

console.log("\n-- Alice (host) leaves");
alice.emit("room:leave");
await wait(300);

[alice, bob, carol].forEach((s) => s.close());
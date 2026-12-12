# Office Royale server

Node + Express + Socket.IO. Game state lives in memory, so a restart ends all rooms.

## Run
```bash
npm install
npm run dev        # http://localhost:3001, health check at /health
```
Env vars: `PORT` (default 3001), `CLIENT_ORIGIN` (comma-separated allowed frontend
URLs; when unset any origin is allowed, so always set it in production).

## Balance simulator
```bash
npm run sim -- 400 4 4 fair '{"label":"baseline"}' '{"label":"5 cards","hand":5}'
```
Arguments: matches, players, hand size, bot (`random`, `smart`, `mixed`, `fair`), then
any number of JSON scenarios (rule overrides, or `cards` stat overrides per card id).
Use `fair` for card balance. The other bots have habits that skew the numbers.

## Integration tests
Start the server with fast timers first, then run a test in another terminal:
```bash
TIMER_SCALE=0.1 npm run dev
npm run test:reconnect
npm run test:spectator
```

## Tuning
All numbers live in `src/config/gameRules.js`. Cards live in `src/data/cards.json` and are
validated at startup, so a bad card stops the server with a clear message.
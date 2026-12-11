# Office Royale

A browser-based, real-time multiplayer free-for-all card battler built
around fictionalized versions of coworkers. Players create or join a
room, receive randomly dealt character cards, and battle until one
player remains.

The first release focuses on getting a match running quickly. It
deliberately avoids accounts, persistent databases, matchmaking,
progression, shops, and other systems that are not needed to play with
friends.

## 1. MVP goals

-   Play online across different networks (office Wi-Fi, mobile
    hotspots, other networks).
-   Support **2--10 players** in one room.
-   Let a player enter a display name and create or join a room using a
    **6-character room code**.
-   Let the host choose a hand size of **5, 6, or 7 cards per player**.
-   Shuffle and deal cards randomly on the server.
-   Run a **round-based, free-for-all** match.
-   Each player controls **one active character at a time**.
-   End the match when one player remains.
-   Keep the UI polished, responsive, and game-like, with a consistent
    pixel-art visual identity.

## 2. Core player flow

1.  A player opens the public game URL.
2.  They enter a display name.
3.  They choose **Create Room** or **Join Room**.
4.  The room creator becomes the host and receives a room code.
5.  Other players enter that code to join.
6.  The lobby displays the players who have joined and the host's
    selected settings.
7.  The host chooses the hand size (5, 6, or 7) and starts the match
    once at least two players are present.
8.  The server shuffles the shared card pool and deals the selected
    number of cards to each player.
9.  Players take turns in a fixed order. On a turn, a player chooses one
    legal action.
10. Eliminated players are skipped. The last player with a living
    character wins.

Joining is disabled once the match starts. Do not allow late players to
enter an active match in the MVP.

## 3. Match rules

### Players and cards

-   Minimum players: **2**.
-   Maximum players: **10**.
-   Each player receives **5--7 cards**, selected by the host before the
    match starts.
-   All players draw from the same shuffled card pool.
-   The server performs the shuffle and dealing. Never trust the browser
    to decide which cards a player receives.
-   A player's hand is private. A player can see their own cards; other
    players must not receive their hand data.
-   The exact card count, available card catalogue, and card definitions
    should be data-driven.

### One active character, with switching

Each player receives a hand of 5–7 character cards, but controls **only one active character on the battlefield at a time**. The other cards remain available as that player's bench.

- Before the first turn, each player chooses one card from their hand as their starting active character.
- During their turn, a player may switch their active character to another living card in their hand.
- **Switching uses the player's entire turn.** They cannot switch and then attack or use an ability in the same turn.
- The outgoing character returns to the bench with its remaining HP and applicable status effects preserved. Switching does not heal it.
- A player cannot switch to a defeated character.
- If an active character is defeated, its owner must promote another living card from their hand as a forced replacement. This is not an attack or ability and does not consume a normal turn.
- A player is eliminated only when all of their cards have been defeated.
- Opponents can target only the currently active character. Benched cards cannot be targeted.

This is a Pokémon-style active/bench system: one active character per player, with tactical switching between turns. The server must validate switches and preserve each card's state.

### Turn order

-   The server establishes a turn order when the match starts.
-   Every living player gets one turn per round, in that order.
-   A round ends after every living player has either completed or timed
    out on their turn.
-   The next round begins with the next eligible player in the
    established order.
-   Eliminated players are skipped.
-   The server is authoritative about whose turn it is.
-   Only the current player may submit a turn action.
-   Use a **30-second turn timer** in the MVP. When time expires, the
    server applies a default action (recommended: basic attack against a
    randomly selected valid opponent). The timeout action must be
    visible in the battle log.
-   The host does not get extra turns or combat advantages.

### Actions

Each turn allows **one primary action**:

1.  **Basic Attack** --- attack one living opponent.
2.  **Active Ability 1** --- use the character's first active ability,
    if legal and available.
3.  **Active Ability 2** --- use the character's second active ability,
    if legal and available.
4.  **Defend** --- reduce incoming damage until the start of that
    player's next turn.
5.  **Switch Character** --- switch to another living card in the player's
    hand. This consumes the entire turn.

Passive abilities trigger automatically when their conditions are met.
Weaknesses apply automatically when their conditions are met. Abilities
may have cooldowns or usage limits if specified in their card data.

The server validates every action, including turn ownership, target
validity, cooldowns, usage limits, and whether the player is still
alive. The client may show disabled controls, but client-side checks are
only for user experience; the server is the source of truth.

### Free-for-all targeting and victory

-   Every living player may target any other living player.
-   There are no fixed teams in the MVP.
-   Temporary alliances may happen socially, but the game does not
    enforce or track them.
-   An active character is defeated when its HP reaches zero. Its owner
    must promote another living card from their hand if one is available.
-   A player is eliminated only when all their cards have been defeated.
-   The last player with at least one living card wins.
-   If simultaneous effects eliminate all remaining players, handle it
    as a draw rather than inventing a winner.

### Recommended initial combat defaults

Keep these values in one central game-rules configuration so they can be
tuned without changing UI components:

-   Each character has HP, ATK, DEF, and SPD.
-   SPD determines initial turn order; ties are resolved randomly by the
    server.
-   Basic attack damage is calculated by the game engine using attacker
    ATK and defender DEF, with a minimum of 1 damage.
-   Defend reduces incoming damage until the defender's next turn.
-   Damage, healing, shields, cooldowns, and status effects are resolved
    on the server.
-   Avoid adding complicated status effects until the basic loop is fun
    and stable.

Exact numeric balancing should be done after a small playtest with
placeholder cards.

## 4. Character card model

Each character card contains:

-   `id`: stable unique identifier.
-   `name`: character name or nickname.
-   `title`: optional role/title.
-   `form`: e.g. Normal, Sleeper, Tank, Support, Berserk.
-   `image`: path or URL to the pixel-art portrait.
-   `rarity`: optional display category; rarity must not automatically
    determine power.
-   `stats`: HP, ATK, DEF, SPD.
-   `passive`: one always-on ability.
-   `activeAbilities`: exactly two active abilities.
-   `weakness`: one disadvantage or trigger.
-   Optional tags for filtering and future balancing.

Example shape (illustrative only):

``` json
{
  "id": "character_ali_normal",
  "name": "Ali",
  "title": "The Developer",
  "form": "Normal",
  "image": "/cards/ali-normal.png",
  "rarity": "rare",
  "stats": {
    "hp": 100,
    "atk": 15,
    "def": 8,
    "spd": 10
  },
  "passive": {
    "id": "debugging_instinct",
    "name": "Debugging Instinct",
    "description": "Illustrative passive description.",
    "trigger": "on_turn_start",
    "effect": {
      "type": "placeholder"
    }
  },
  "activeAbilities": [
    {
      "id": "quick_fix",
      "name": "Quick Fix",
      "description": "Illustrative active ability description.",
      "target": "opponent",
      "cooldown": 0,
      "effect": {
        "type": "placeholder"
      }
    },
    {
      "id": "code_review",
      "name": "Code Review",
      "description": "Illustrative active ability description.",
      "target": "self",
      "cooldown": 1,
      "effect": {
        "type": "placeholder"
      }
    }
  ],
  "weakness": {
    "id": "production_deadline",
    "name": "Production Deadline",
    "description": "Illustrative weakness description.",
    "trigger": "placeholder",
    "effect": {
      "type": "placeholder"
    }
  }
}
```

The example is not a final balance specification. Define a small set of
supported effect types (damage, heal, shield, stat modifier, status
effect, skip/limit action) and validate card data against those types.
Avoid storing executable JavaScript in JSON.

### Multiple forms for one person

The same coworker may have multiple distinct cards/forms, such as Normal
and Sleeper. Each form has its own stats, art, passive, two active
abilities, and weakness. Give each form a separate card ID while
optionally linking them through a shared `characterGroupId`.

Do not build form transformations or upgrades in the MVP unless needed
for the basic match.

## 5. Screens and frontend requirements

### Home screen

-   Game logo/title and short tagline.
-   Display-name input.
-   Create Room button.
-   Join Room button and room-code input.
-   Clear validation and connection status messages.

### Lobby

-   Room code displayed prominently with a copy button.
-   List of connected players and host indicator.
-   Host-only hand-size selector: 5, 6, or 7 cards.
-   Start Match button, disabled until at least two players have joined.
-   Non-host players see the selected settings but cannot change them.
-   Show player count, maximum capacity, and connection state.
-   Allow a player to leave the room before the match starts.

### Card selection

-   Display the player's private dealt hand.
-   Let the player select one card as their active character.
-   Clearly show card stats, passive, active abilities, and weakness.
-   Do not expose other players' private hands.
-   When all players have selected, the server begins the first turn.

### Battle screen

-   Display every player's active character, portrait, HP, status
    effects, and alive/eliminated state.
-   Display the local player's bench, including remaining HP and defeated
    cards.
-   Let the current player switch to another living card, clearly showing
    that switching consumes their turn.
-   Clearly highlight the current player and whose turn is next.
-   Display the current player's available actions and legal targets.
-   Show a visible countdown timer.
-   Show a battle/event log for attacks, ability effects, eliminations,
    timeouts, and victory.
-   Make it obvious when it is not the local player's turn.
-   Support mobile and desktop layouts.

### Match result

-   Announce the winner.
-   Show a concise match recap and battle log.
-   Provide a return-to-lobby or create-new-room path. A rematch can
    reuse the room with a fresh shuffle.

## 6. Technical architecture

### Recommended stack

  -----------------------------------------------------------------------
  Area                                Technology
  ----------------------------------- -----------------------------------
  Frontend                            React + Vite

  Language                            JavaScript (JSX) or TypeScript if
                                      the implementation benefits from
                                      stronger typing

  Styling                             Tailwind CSS

  Animation                           Framer Motion

  Client state                        Zustand

  Realtime communication              Socket.IO client

  Backend                             Node.js + Express

  Realtime server                     Socket.IO

  Initial card data                   JSON

  Initial room state                  In-memory server storage
  -----------------------------------------------------------------------

Keep the backend small. There is no need for PostgreSQL, Redis,
authentication, or a microservice architecture in the MVP.

### Network requirements

Players may be on completely different networks. Deploy the backend to a
public hosting service with a public HTTPS URL. All clients connect
outbound to that server; they must not connect directly to one another
or rely on the office LAN.

Use Socket.IO so the connection can use WebSocket and fall back to HTTP
long-polling where necessary. Configure production CORS for the deployed
frontend origin. Use secure WebSocket/HTTPS in production.

Do not host the production server on a developer's laptop. Do not assume
all office networks permit every transport. Test from at least two
genuinely different networks, including a mobile hotspot.

### Server-authoritative game state

The backend is the authority for:

-   Room membership and host identity.
-   Match settings.
-   Card shuffle and dealing.
-   Private player hands.
-   Active character selection.
-   Turn order and turn timer.
-   HP, damage, healing, shields, cooldowns, and status effects.
-   Legal actions and targets.
-   Eliminations and winner determination.

Clients send **intentions** (e.g. "use ability 1 on player X"), not
updated game state. The server validates the intention, applies the
action, then broadcasts the resulting public state.

Never trust a client to report damage, HP, card draws, turn ownership,
or the winner.

### Suggested project structure

``` text
office-royale/
├── client/
│   ├── public/
│   │   └── cards/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── features/
│       │   ├── lobby/
│       │   ├── cards/
│       │   └── battle/
│       ├── hooks/
│       ├── store/
│       ├── socket/
│       ├── styles/
│       └── App.jsx
├── server/
│   └── src/
│       ├── index.js
│       ├── socket/
│       │   ├── roomHandlers.js
│       │   └── gameHandlers.js
│       ├── rooms/
│       │   └── roomManager.js
│       ├── game/
│       │   ├── gameEngine.js
│       │   ├── deckManager.js
│       │   ├── turnManager.js
│       │   └── effects.js
│       ├── data/
│       │   └── cards.json
│       └── config/
│           └── gameRules.js
└── README.md
```

Keep modules focused, but do not create abstractions that do not serve
the MVP.

## 7. Realtime events (suggested contract)

Use consistent event names and validate payloads on the server.

### Client → server

-   `room:create` --- create a room with player name.
-   `room:join` --- join using room code and player name.
-   `room:leave` --- leave a lobby.
-   `room:updateSettings` --- host updates hand size.
-   `game:start` --- host requests match start.
-   `game:selectCharacter` --- player chooses their starting active
    character from their dealt hand.
-   `game:action` --- current player submits an action and optional
    target, including a switch-character action.
-   `game:requestState` --- request the caller's current authorized
    state after reconnecting.

### Server → client

-   `room:created` --- room code and initial lobby state.
-   `room:updated` --- public lobby state.
-   `room:error` --- safe, user-readable error.
-   `game:started` --- match has started.
-   `game:hand` --- private hand sent only to its owner.
-   `game:state` --- public match state.
-   `game:turnStarted` --- current turn, deadline, and eligible player.
-   `game:actionResolved` --- result of an action.
-   `game:log` --- battle log entry.
-   `game:playerEliminated` --- elimination event.
-   `game:finished` --- winner and final result.
-   `player:connectionChanged` --- player connection status.

These are suggested names, not a requirement to implement every event as
a separate message if a simpler consistent contract is preferable.

## 8. Room and disconnect handling

For the MVP:

-   Rooms are stored in server memory.
-   Room codes must be unique among active rooms.
-   Validate room codes and player names; trim whitespace and enforce
    reasonable length limits.
-   Prevent duplicate joins and room over-capacity.
-   If the host disconnects in the lobby, assign host to another
    connected player.
-   If a player disconnects during a match, mark them disconnected and
    allow a short reconnection window (recommended: 60 seconds).
-   Reconnect using a temporary session/reconnection token, not just a
    display name.
-   If a player does not reconnect before the window expires, mark them
    eliminated or forfeit them using a clearly communicated rule.
-   If the host disconnects during a match, the match continues; host
    status must not control turn resolution.
-   Clean up empty rooms and completed rooms after a short expiry
    period.
-   A server restart ends all in-memory rooms. This is acceptable for
    the MVP and should be communicated in the UI if it occurs.

## 9. Privacy and coworker artwork

The game uses recognizable coworker-inspired characters. Obtain each
person's permission before using their photo, likeness, name, or
identifiable personal details. Make participation voluntary and allow a
person to decline or request removal of their character.

Keep the tone playful rather than humiliating. Avoid real-world
sensitive traits, private information, harassment, or
abilities/weaknesses that could be used to target or embarrass someone.
Prefer fictional nicknames and workplace-safe inside jokes.

Store only the artwork and character data needed for the game. Do not
add photo uploads or public user-generated content to the MVP.

## 10. Development milestones

### Milestone 1 --- Static frontend

-   Establish the visual style and responsive layout.
-   Build home screen, lobby mockup, card component, card detail view,
    and battle screen with mock data.
-   Create a reusable card catalogue format.
-   Use placeholder pixel-art cards until approved character art is
    ready.

### Milestone 2 --- Local game engine

-   Implement shuffle and deal logic.
-   Implement starting active-character selection and Pokémon-style
    switching.
-   Preserve HP/status for benched cards and handle forced replacement
    after a knockout.
-   Implement turn order, turn timer, basic attack, defend, and
    elimination.
-   Implement passive, active ability, and weakness effect handling.
-   Test game rules without networking.

### Milestone 3 --- Multiplayer rooms

-   Add Socket.IO server and client.
-   Implement create/join room and lobby updates.
-   Add host settings and match start.
-   Deal private hands and synchronize active-character selection.

### Milestone 4 --- Online battles

-   Add server-authoritative actions and state broadcasts.
-   Add turn timer and timeout behavior.
-   Add battle log, elimination, and winner announcement.
-   Add disconnect/reconnect handling.

### Milestone 5 --- Deployment and playtesting

-   Deploy frontend and backend publicly.
-   Configure production CORS and HTTPS.
-   Test across different networks.
-   Playtest with 2, 4, and 10 players.
-   Tune card stats, damage, cooldowns, and turn duration based on
    actual matches.

## 11. MVP acceptance checklist

The MVP is ready when:

-   [ ] A player can enter a name and create a room.
-   [ ] The room creator receives a shareable 6-character code.
-   [ ] Other players can join with that code from different networks.
-   [ ] A room supports 2--10 players and rejects the 11th player.
-   [ ] The host can select 5, 6, or 7 cards per player.
-   [ ] The host can start a match with at least two players.
-   [ ] The server shuffles and deals cards randomly.
-   [ ] Each player sees only their own hand.
-   [ ] Each player selects exactly one active character.
-   [ ] Turn order is consistent for all connected players.
-   [ ] Only the current player can perform an action.
-   [ ] Basic attacks, abilities, defense, passive effects, and
    weaknesses resolve on the server.
-   [ ] The 30-second timer advances stalled turns using the documented
    timeout rule.
-   [ ] Eliminated players cannot take turns or be targeted.
-   [ ] The last surviving player is declared the winner.
-   [ ] Players can reconnect during the configured reconnection window.
-   [ ] The game remains usable on desktop and mobile browsers.

## 12. Explicitly out of scope for version one

Do not implement these unless the MVP is already playable and stable:

-   Accounts, passwords, profiles, and persistent player identity.
-   Database-backed match history.
-   Ranked matchmaking, leaderboards, or tournaments.
-   Card packs, shops, trading, or collection progression.
-   Character leveling, upgrades, equipment, or transformations.
-   Teams, alliances as a formal mechanic, or multiple active
    characters.
-   Spectator mode.
-   Chat or voice communication.
-   Admin dashboard or self-service character creator.
-   Persistent rooms across server restarts.

## Product direction

Build a fun, fast, easy-to-join office game first. Prioritize readable
cards, clear turn feedback, reliable multiplayer synchronization, and
short matches over feature count. Keep character definitions and combat
rules data-driven so new coworkers, alternate forms (such as Sleeper),
and future game modes can be added without rebuilding the core.

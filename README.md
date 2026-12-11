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
-   Support **2--5 active players** in one room, plus **spectators** for
    ongoing matches.
-   Let a player enter a display name and create or join a room using a
    **6-character room code**.
-   Let the host choose a hand size of **5, 6, or 7 cards per player**.
-   Shuffle and deal card instances randomly on the server (allowing
    duplicate character cards).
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
5.  Other players enter that code to join (up to 5 active players).
6.  The lobby displays the players who have joined and the host's
    selected settings.
7.  The host chooses the hand size (5, 6, or 7) and starts the match
    once at least two players are present.
8.  The server shuffles the shared card pool and deals the selected
    number of card instances to each player.
9.  Players take turns in a fixed order. On a turn, a player chooses one
    legal action.
10. Eliminated players are skipped. The last player with a living
    character wins.

### Spectator mode

-   Anyone with the room code can join as a **spectator** once a match
    has started (or if the active player cap of 5 is reached).
-   Spectators do not count toward the 5-player match limit.
-   Spectators see the public battlefield, active characters, HP, turn
    order, abilities used, AFK indicators, and the battle log.
-   Spectators cannot interact with the match or perform actions.
-   Spectators must never receive or view players' private hands.

## 3. Match rules

### Players, cards, and duplicates

-   Minimum active players: **2**.
-   Maximum active players: **5** (unlimited or configurable cap for
    spectators).
-   Each player receives **5--7 cards**, selected by the host before the
    match starts.
-   All players draw from the same shuffled card pool.
-   **Duplicate cards are allowed:** The deck is a collection of unique
    card instances rather than unique character IDs. A player's hand may
    contain multiple copies of the same coworker card (e.g., three
    copies of *Ali — Normal*).
-   Each card instance tracks its own independent HP, cooldowns, and
    battle state.
-   The server performs the shuffle and dealing. Never trust the browser
    to decide which cards a player receives.
-   A player's hand is private. A player can see their own cards; other
    players and spectators must not receive their hand data.
-   The exact card count, available card catalogue, and card definitions
    should be data-driven.

### One active character, with switching

Each player receives a hand of 5–7 character cards, but controls **only
one active character on the battlefield at a time**. The other cards
remain available as that player's bench.

-   Before the first turn, each player chooses one card from their hand
    as their starting active character.
-   During their turn, a player may switch their active character to
    another living card in their hand.
-   **Switching consumes the player's entire turn.** They cannot switch
    and then attack or use an ability in the same turn.
-   The outgoing character returns to the bench with its remaining HP,
    cooldowns, and applicable status effects preserved. Switching does
    not heal it.
-   A player cannot switch to a defeated character.
-   Opponents can target only the currently active character. Benched
    cards cannot be targeted.

This is a Pokémon-style active/bench system: one active character per
player, with tactical switching between turns. The server must validate
switches and preserve each card instance's state.

### Character death and replacement phase

When an active character's HP reaches zero:

-   The match enters a dedicated **character replacement phase**.
-   The defeated character is removed from the player's available hand.
-   If no surviving cards remain in that player's hand, the player is
    immediately eliminated.
-   If surviving cards remain, the owning player has **approximately 20
    seconds** to select another living card from their bench.
-   The selected character enters the battlefield as their new active
    character, and normal turn progression resumes.
-   If the player fails to choose before the 20-second timer expires,
    the server automatically selects a random surviving card from their
    hand.
-   Replacement does not consume a normal turn.

### Turn order and AFK handling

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
    server applies a default automatic action (a basic attack against a
    randomly selected valid opponent). The timeout action must be
    visible in the battle log.
-   **AFK handling:** If a player triggers **three consecutive automatic
    attacks** due to turn timeouts:
    -   The server marks the player as **AFK** and displays a visible AFK
        indicator to all players and spectators.
    -   The server continues executing automatic basic attacks on their
        subsequent turns (without stalling the match) so the game keeps
        flowing.
    -   If the player returns and submits a manual action (or
        reconnects), their AFK status is cleared and they regain full
        control.
-   The host does not get extra turns or combat advantages.

### Actions and cooldowns

Each turn allows **one primary action**:

1.  **Basic Attack** --- attack one living opponent. **Has no cooldown**
    and is always available.
2.  **Active Ability 1** --- use the character's first active ability,
    if legal and off cooldown.
3.  **Active Ability 2** --- use the character's second active ability,
    if legal and off cooldown.
4.  **Defend** --- reduce incoming damage until the start of that
    player's next turn. **Has a 2-turn cooldown** and cannot be used
    repeatedly on consecutive turns.
5.  **Switch Character** --- switch to another living card in the
    player's hand. Consumes the entire turn.

**Cooldown rules:**

-   **Basic Attack:** 0-turn cooldown (always usable).
-   **Defend:** 2-turn cooldown after use to prevent defensive stalling.
-   **Active Abilities:** Cooldowns are defined individually per ability
    in the card data rather than applying a universal cooldown across
    all attacks.

Passive abilities trigger automatically when their conditions are met.
Weaknesses apply automatically when their conditions are met.

The server validates every action, including turn ownership, target
validity, cooldowns, usage limits, and whether the player is still
alive. The client may show disabled controls, but client-side checks are
only for user experience; the server is the source of truth.

### Free-for-all targeting and victory

-   Every living player may target any other living player.
-   There are no fixed teams in the MVP.
-   Temporary alliances may happen socially, but the game does not
    enforce or track them.
-   A player is eliminated only when all their card instances have been
    defeated.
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
-   Defend reduces incoming damage until the defender's next turn (with
    a 2-turn cooldown).
-   Damage, healing, shields, cooldowns, and status effects are resolved
    on the server per card instance.
-   Avoid adding complicated status effects until the basic loop is fun
    and stable.

Exact numeric balancing will be tuned using automated bot simulations
before wider playtesting.

## 4. Character card model

Each character definition in the catalogue contains:

-   `id`: stable card template identifier (e.g., `character_ali_normal`).
-   `name`: character name or nickname.
-   `title`: optional role/title.
-   `form`: e.g. Normal, Sleeper, Tank, Support, Berserk.
-   `image`: path or URL to the pixel-art portrait.
-   `rarity`: optional display category; rarity must not automatically
    determine power.
-   `stats`: HP, ATK, DEF, SPD.
-   `passive`: one always-on ability.
-   `activeAbilities`: exactly two active abilities, each with its own
    individual `cooldown`.
-   `weakness`: one disadvantage or trigger.
-   Optional tags for filtering and future balancing.

When dealt into a match, each card is wrapped in a **card instance**
with a unique `instanceId` (e.g., `uuid`) so duplicate copies of the
same character definition maintain separate HP, cooldowns, and status
effects.

Example template shape (illustrative only):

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
      "cooldown": 1,
      "effect": {
        "type": "placeholder"
      }
    },
    {
      "id": "code_review",
      "name": "Code Review",
      "description": "Illustrative active ability description.",
      "target": "self",
      "cooldown": 3,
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

### Multiple forms and duplicates

-   The same coworker may have multiple distinct card forms, such as
    Normal and Sleeper. Each form has its own stats, art, passive, two
    active abilities, and weakness. Give each form a separate card
    template ID while optionally linking them through a shared
    `characterGroupId`.
-   In addition, multiple copies (duplicates) of the exact same form may
    be dealt in a match. Each copy is instantiated separately at match
    start.
-   Do not build form transformations or upgrades in the MVP unless
    needed for the basic match.

## 5. Screens and frontend requirements

### Home screen

-   Game logo/title and short tagline.
-   Display-name input.
-   Create Room button.
-   Join Room button and room-code input (supports joining a lobby as a
    player or an active match as a spectator).
-   Clear validation and connection status messages.

### Lobby

-   Room code displayed prominently with a copy button.
-   List of connected players and host indicator.
-   Host-only hand-size selector: 5, 6, or 7 cards.
-   Start Match button, disabled until at least two players have joined.
-   Non-host players see the selected settings but cannot change them.
-   Show player count, maximum capacity (5 players), and connection
    state.
-   Allow a player to leave the room before the match starts.

### Card selection

-   Display the player's private dealt hand (including any duplicate
    card instances).
-   Let the player select one card instance as their active character.
-   Clearly show card stats, passive, active abilities (with individual
    cooldowns), and weakness.
-   Do not expose other players' private hands.
-   When all players have selected, the server begins the first turn.

### Battle screen

-   Display every player's active character, portrait, HP, status
    effects, AFK badge (if applicable), and alive/eliminated state.
-   Display the local player's bench, including remaining HP and defeated
    cards (hidden in spectator view).
-   Show a dedicated replacement prompt with a 20-second countdown when
    the local player's active character is defeated.
-   Let the current player switch to another living card, clearly showing
    that switching consumes their turn.
-   Clearly highlight the current player and whose turn is next.
-   Display the current player's available actions, remaining cooldowns
    (including the 2-turn Defend cooldown), and legal targets.
-   Show a visible countdown timer.
-   Show a battle/event log for attacks, ability effects, eliminations,
    timeouts, AFK changes, and victory.
-   Include a clear "Spectating" banner and hide all action/hand controls
    when viewing as a spectator.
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

### Network and deployment posture

-   Deployment provider remains undecided; avoid locking the codebase
    into vendor-specific infrastructure.
-   Players may be on completely different networks. When deployed, the
    backend will run on a public HTTPS URL with clients connecting
    outbound.
-   Use Socket.IO so connections can use WebSocket and fall back to HTTP
    long-polling where necessary. Configure CORS via environment
    variables for flexible deployment.
-   Test across genuinely different networks (e.g., office Wi-Fi and
    mobile hotspot) prior to group playtests.

### Server-authoritative game state

The backend is the authority for:

-   Room membership, spectator list, and host identity.
-   Match settings.
-   Card shuffle, instance generation, and dealing.
-   Private player hands.
-   Active character selection and death replacement phases.
-   Turn order, turn timer, and AFK tracking.
-   HP, damage, healing, shields, individual cooldowns, and status
    effects per card instance.
-   Legal actions and targets.
-   Eliminations and winner determination.

Clients send **intentions** (e.g. "use ability 1 on player X"), not
updated game state. The server validates the intention, applies the
action, then broadcasts the resulting public state (filtering out
private hands for opponents and spectators).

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
│       ├── simulation/
│       │   ├── botPlayer.js
│       │   └── matchRunner.js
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
-   `room:join` --- join using room code and player name (automatically
    assigns spectator role if match is already in progress).
-   `room:leave` --- leave a lobby or stop spectating.
-   `room:updateSettings` --- host updates hand size.
-   `game:start` --- host requests match start.
-   `game:selectCharacter` --- player chooses their starting active
    character instance from their dealt hand.
-   `game:replaceCharacter` --- player chooses a surviving card instance
    during the character death replacement phase.
-   `game:action` --- current player submits an action and optional
    target, including a switch-character action.
-   `game:requestState` --- request the caller's current authorized
    state after reconnecting.

### Server → client

-   `room:created` --- room code and initial lobby state.
-   `room:updated` --- public lobby state (players and spectators).
-   `room:error` --- safe, user-readable error.
-   `game:started` --- match has started.
-   `game:hand` --- private hand sent only to its owning player (never
    to spectators).
-   `game:state` --- public match state (battlefield, HP, turn order,
    AFK flags, cooldowns).
-   `game:turnStarted` --- current turn, deadline, and eligible player.
-   `game:replacementRequired` --- triggers the 20-second character
    replacement phase after an active character is defeated.
-   `game:actionResolved` --- result of an action.
-   `game:log` --- battle log entry.
-   `game:playerAfkChanged` --- player AFK status toggled on/off.
-   `game:playerEliminated` --- elimination event.
-   `game:finished` --- winner and final result.
-   `player:connectionChanged` --- player connection status.

These are suggested names, not a requirement to implement every event as
a separate message if a simpler consistent contract is preferable.

## 8. Room, AFK, and disconnect handling

For the MVP:

-   Rooms are stored in server memory.
-   Room codes must be unique among active rooms.
-   Validate room codes and player names; trim whitespace and enforce
    reasonable length limits.
-   Prevent duplicate active player joins and enforce the 5-player active
    cap; allow late joiners to enter active matches as spectators.
-   If the host disconnects in the lobby, assign host to another
    connected player.
-   **AFK automation:** Three consecutive turn timeouts mark a player as
    AFK, displaying an indicator to everyone while the server continues
    executing automatic basic attacks on their turns so the match never
    stalls. Submitting any valid action or reconnecting restores normal
    player control.
-   If a player disconnects during a match, mark them disconnected and
    allow a reconnection window (recommended: 60 seconds) while AFK/auto
    turn rules prevent the match from freezing.
-   Reconnect using a temporary session/reconnection token, not just a
    display name.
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

### Milestone 1 --- Frontend UI and card system

-   Establish the visual style and responsive layout.
-   Build home screen, lobby mockup, card component, card detail view,
    and battle screen with mock data.
-   Create a reusable, data-driven card catalogue supporting duplicate
    instances.
-   Use placeholder pixel-art cards until approved character art is
    ready.

### Milestone 2 --- Core game engine and turn mechanics

-   Implement shuffle and deal logic for card instances (allowing
    duplicates).
-   Implement starting active-character selection and Pokémon-style
    switching (consuming the full turn).
-   Preserve HP, status effects, and individual cooldowns for benched
    card instances.
-   Implement the dedicated character death replacement phase (with
    20-second timer and random fallback).
-   Implement turn order, turn timer, basic attack (0 cooldown), defend
    (2-turn cooldown), individual ability cooldowns, and elimination.
-   Implement passive, active ability, and weakness effect handling.

### Milestone 3 --- Automated AI/bot testing harness

-   Build AI/bot players capable of playing complete matches
    automatically against the core game engine.
-   Create a simulation runner that executes hundreds of matches in
    seconds and outputs win rates, match lengths, card survival stats,
    and ability usage reports.

### Milestone 4 --- Balance testing and gameplay adjustments

-   Analyze bot simulation data to identify overpowered/underpowered
    cards and detect matches that stall or run too long.
-   Tune character stats, damage formulas, and individual ability/defend
    cooldowns before opening the game to human players.

### Milestone 5 --- Multiplayer rooms and Socket.IO

-   Add Socket.IO server and client.
-   Implement create/join room (up to 5 players) and lobby updates.
-   Add host settings (5, 6, or 7 cards) and match start.
-   Deal private card-instance hands and synchronize active-character
    selection, replacement phases, and server-authoritative turns.

### Milestone 6 --- Spectator mode

-   Allow anyone with the room code to join an ongoing match as a
    spectator without counting toward the 5-player cap.
-   Broadcast battlefield, HP, turn order, abilities used, and battle
    log to spectators while strictly filtering out private hands and
    disabling interactive controls.

### Milestone 7 --- Disconnect, AFK, and reconnection handling

-   Implement the 3-consecutive-timeout AFK rule, public AFK badges,
    continued automatic actions, and control recovery.
-   Implement session-token reconnection for disconnected players and
    spectators.
-   Handle host migration in the lobby and resilient match continuation
    in-game.

### Milestone 8 --- Final UI polish and deployment planning

-   Refine animations, sound/visual feedback, battle log clarity, and
    mobile responsiveness.
-   Conduct cross-network playtests with coworkers.
-   Finalize hosting provider selection (currently undecided) and
    configure production HTTPS/CORS when ready.

## 11. MVP acceptance checklist

The MVP is ready when:

-   [ ] A player can enter a name and create a room.
-   [ ] The room creator receives a shareable 6-character code.
-   [ ] Other players can join with that code from different networks.
-   [ ] A room supports 2--5 active players and routes additional/late
        joiners to spectator mode.
-   [ ] Spectators can watch ongoing matches without seeing private
        hands or interacting with the game.
-   [ ] The host can select 5, 6, or 7 cards per player.
-   [ ] The host can start a match with at least two players.
-   [ ] The server shuffles and deals card instances randomly, properly
        supporting duplicate copies of the same coworker card with
        independent HP/state.
-   [ ] Each player sees only their own hand.
-   [ ] Each player selects exactly one active character.
-   [ ] Turn order is consistent for all connected players and
        spectators.
-   [ ] Only the current player can perform an action.
-   [ ] Basic attacks (no cooldown), abilities (individual cooldowns),
        defense (2-turn cooldown), passive effects, and weaknesses
        resolve on the server.
-   [ ] Switching active characters consumes the entire turn.
-   [ ] Defeating an active character triggers the ~20-second
        replacement phase with automatic random fallback.
-   [ ] The 30-second turn timer executes automatic basic attacks on
        timeout, marks players AFK after 3 consecutive timeouts, and
        allows them to regain control upon return.
-   [ ] Eliminated players cannot take turns or be targeted.
-   [ ] The last surviving player is declared the winner.
-   [ ] Players can reconnect during the configured reconnection window.
-   [ ] Bot simulations confirm balanced win rates and reasonable match
        durations.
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
-   Chat or voice communication.
-   Admin dashboard or self-service character creator.
-   Persistent rooms across server restarts.

## Product direction

Build a fun, fast, easy-to-join office game first. Prioritize readable
cards, clear turn feedback, reliable multiplayer synchronization, and
well-balanced short matches over feature count. Keep character
definitions and combat rules data-driven so new coworkers, alternate
forms (such as Sleeper), and future game modes can be added without
rebuilding the core.
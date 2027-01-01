# Overview

`sarba-nas-backend-hosting` is a small Express backend that currently hosts a **Bingo game room service**. It manages player names, room creation, room joining, and game start for a two-player bingo game.

## Tech stack

| Component | Detail |
|---|---|
| Runtime | Node.js (CommonJS) |
| HTTP framework | Express 5 (`express@^5.3.0`) |
| Config | `dotenv` (loads `.env`; `.env` is gitignored) |
| Module resolution | `module-alias` with `@root` → repo root |
| Dev tooling | `nodemon` (`npm run dev`) |

## How to run

```bash
npm install
npm run dev    # development, auto-restart via nodemon
npm start      # production-style: node server.js
```

The server listens on `0.0.0.0` at `process.env.PORT` (default `3000`).

## Current feature set

1. **Health check** — `GET /generic/health`
2. **Bingo game rooms** — under `/games/bingo`:
   - Set a player name
   - Generate a unique 6-character room code
   - Join an existing room (max 2 players)
   - Start a game (requires both players)

## Known limitations (important for AI agents)

- **No persistence:** room state lives in a module-level array; restarting the server wipes all rooms.
- **No authentication:** player names are client-supplied strings, not tied to any identity.
- **No game logic:** `start-game` only validates that two players exist; there is no actual bingo board or gameplay.
- **No tests:** `npm test` is a stub.
- **Case sensitivity:** room codes are generated uppercase; `join-room` and `start-game` normalize input with `.trim().toUpperCase()`, but `get-room-code` returns codes as generated.
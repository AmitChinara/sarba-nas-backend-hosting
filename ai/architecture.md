# Architecture

## Layered structure

```mermaid
graph TD
    A[server.js<br/>Express app, dotenv, module-alias] --> B[router.js<br/>route mounting]
    B --> C[controllers/generic_controller.js]
    B --> D[controllers/game_controller.js]
    C --> E[services/generic_services.js]
    D --> F[controllers/bingo_controllers.js]
    F --> G[services/game_services/bingo_services.js]
    G --> H[utils/helpers/bingo_helpers.js]
```

The code follows a **router → controller → service → helper** layering:

- **`server.js`** — bootstrap only: loads `.env`, registers `module-alias`, enables JSON body parsing, mounts the router, listens on `0.0.0.0:PORT`.
- **`router.js`** — top-level route map. Mounts `/generic` → generic controller, `/games` → game controller.
- **Controllers** — thin Express routers that delegate each route to a service function. They contain no logic.
- **Services** — all business logic and request validation. This is where you make behavioral changes.
- **Helpers** (`utils/helpers/`) — pure functions operating on the room data array.

## Request flow example (`POST /games/bingo/join-room`)

1. `server.js` parses the JSON body.
2. `router.js` matches `/games` → `game_controller.js`.
3. `game_controller.js` matches `/bingo` → `bingo_controllers.js`.
4. `bingo_controllers.js` maps the route to `bingo_services.joinRoom`.
5. `joinRoom` validates input, looks up the room in the in-memory `data` array, uses `bingo_helpers.linkUserToRoom` to attach the second player, and returns JSON.

## Module alias convention

All cross-module imports use the `@root` alias:

```js
const service = require('@root/services/game_services/bingo_services');
```

This is configured in `package.json` (`_moduleAliases`) and registered in `server.js` via `require('module-alias/register')`. `jsconfig.json` mirrors the alias for editor IntelliSense. **Always use `@root/...` for imports that cross directories** — relative paths across layers are not the established pattern.

## Adding a new feature (checklist)

1. Create or extend a service file under `services/` with the handler logic.
2. Add routes in the appropriate controller (`controllers/`).
3. Mount the controller in `router.js` (or under an existing controller like `game_controller.js` for game features).
4. Put reusable pure logic in `utils/helpers/`.
5. Update this knowledge base (api-reference.md, file-map.md).
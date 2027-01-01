# Conventions

## Imports

- Use the `@root` alias for all cross-directory imports: `require('@root/services/...')`.
- CommonJS only (`require` / `module.exports`). No ESM.

## Layering rules

- **Controllers** contain zero business logic — they only map routes to service functions.
- **Services** own all validation and response formatting.
- **Helpers** are pure functions that take data as arguments (no hidden state access).

## Validation style

Every handler validates inputs the same way:

```js
if (typeof value !== 'string' || !value.trim()) {
    return res.status(400).json({
        status: 'error',
        message: '<field> is required'
    });
}
```

- Strings are `.trim()`ed before use.
- Room codes are additionally `.toUpperCase()`d before lookup.
- Validation happens early; handlers `return` the response immediately (early-return style, no nested ifs).

## Response format

- Always JSON with a `status` field: `"success"` or `"error"`.
- When spreading a service result into the response, spread it **before** the fixed `status` field (`{ ...room, status: 'success' }`) so a domain field named `status` (e.g. room state `waiting`/`ready`) can never overwrite the response contract.
- Errors always include a human-readable `message`.
- Use `400` for bad input, `404` for missing resources, `409` for conflicts.

## Naming

- Files: `snake_case` with role suffixes — `*_controller.js`, `*_services.js`, `*_helpers.js`.
- Services live under `services/`; game-specific services go in `services/game_services/`.
- Helpers live under `utils/helpers/` and are named `<feature>_helpers.js`.

## WebSocket / signaling

- WebSocket servers attach to the HTTP server via `attachSignalingServer(httpServer)` in the service layer — never in controllers.
- Auth happens during the upgrade handler (query params); reject with HTTP `401` before the socket opens.
- The backend only relays signaling (offer/answer/ice-candidate); it never sits in the real-time media/input path.
- Use heartbeat ping/pong to reap dead sockets.

## Logging

- Use `require('@root/utils/logger')` for debug logging — never raw `console.log` in services/controllers.
- API: `logger.info(message, meta)`, `logger.warn(...)`, `logger.error(...)`. Output format: `[ISO timestamp] [LEVEL] message | key=value pairs`.
- Level is controlled by the `LOG_LEVEL` env var (`info` default, `warn`, `error`).
- Log request entry/exit in `server.js` middleware (health checks excluded), validation rejections in services, and full stack traces only for unexpected (5xx) errors in controllers.

## What to avoid

- Don't add business logic to controllers.
- Don't use relative paths (`../`) for cross-layer imports — use `@root`.
- Don't introduce ESM syntax; the project is CommonJS.
- Don't assume persistence — the current in-memory `data` array is the only state.
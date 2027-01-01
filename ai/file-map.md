# File Map

```
sarba-nas-backend-hosting/
├── server.js                              # Entry point: dotenv, module-alias, Express app, listen
├── router.js                                # Top-level route map: /generic, /games
├── package.json                             # Deps: express, dotenv, module-alias, nodemon
├── jsconfig.json                            # @root path alias for editor IntelliSense
├── .gitignore                               # node_modules/, .env
├── ai/                                      # This knowledge base
│   └── features/                                # Per-feature docs: <feature>.business.md (non-technical) + <feature>.skill.md (technical)
├── controllers/
│   ├── generic_controller.js                # Mounts GET /generic/health → genericService.healthCheck
│   ├── game_controller.js                   # Mounts /bingo → bingo_controllers under /games
│   └── bingo_controllers.js                 # Maps 4 bingo routes to bingo_services handlers
├── services/
│   ├── generic_services.js                  # healthCheck handler
│   ├── media_services/
│   │   ├── stream_services.js               # Room lifecycle (create/join/leave) + in-memory `rooms` Map + authenticateParticipant
│   │   └── input_services.js                # WebSocket signaling server (attachSignalingServer) + transport stub
│   └── game_services/
│       └── bingo_services.js                # All bingo logic + in-memory `data` array
└── utils/
    ├── logger.js                            # Minimal structured logger (info/warn/error, LOG_LEVEL env)
    └── helpers/
        └── bingo_helpers.js                 # Room code generation, room lookup/linking
```

## File-by-file notes

| File | Role |
|---|---|
| `server.js` | Bootstrap. Loads `.env`, registers module-alias, enables `express.json()`, mounts router, listens on `0.0.0.0:PORT`. |
| `router.js` | Single place where top-level URL prefixes are assigned to controllers. Add new top-level features here. Also serves `GET /test-input` (remote-input test page). |
| `controllers/generic_controller.js` | Thin router: `GET /health` → `genericService.healthCheck`. |
| `controllers/game_controller.js` | Thin router: mounts `/bingo` controller under the `/games` prefix. |
| `controllers/bingo_controllers.js` | Thin router: 4 POST/GET routes → `bingo_services` handlers. |
| `services/generic_services.js` | `healthCheck` — returns `{ status: 'healthy' }`. |
| `services/media_services/stream_services.js` | Media room lifecycle: `createRoom`, `joinRoom`, `leaveRoom`, `getRoom`, `authenticateParticipant`. Owns the in-memory `rooms` Map. |
| `services/media_services/input_services.js` | `attachSignalingServer(httpServer)` — WebSocket signaling at `/media/input/signaling` (auth, relay, heartbeat, ICE config). Also `getTransportInfo` stub. |
| `services/game_services/bingo_services.js` | Core logic: `setUserName`, `getRoomCode`, `joinRoom`, `startGame`. Owns the in-memory `data` array. |
| `utils/logger.js` | Minimal structured logger: `info`/`warn`/`error` with ISO timestamps and `key=value` metadata. Level controlled by `LOG_LEVEL` env (default `info`). Used by `server.js` (request/response), `stream_services.js`, `input_services.js`, and `stream_controller.js` (unexpected errors only). |
| `utils/helpers/bingo_helpers.js` | Pure helpers: `generateUniqueRoomCode`, `isRoomCodeAvailable`, `linkUserToRoom`, `getRoomDetails`. |
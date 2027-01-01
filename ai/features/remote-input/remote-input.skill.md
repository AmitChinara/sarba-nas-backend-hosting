# Remote Controller Input Sharing (Remote Play) — Skill File

> **Technical document.** Everything a coding agent needs to work on this feature without reading the source code. For the non-technical overview, see [remote-input.business.md](./remote-input.business.md).

## Feature summary

The backend coordinates WebRTC signaling between a host and guest device so they can exchange controller/keyboard/mouse input over a peer-to-peer data channel. **The backend never sits in the real-time input path** — it only authenticates participants, relays SDP/ICE messages, and tracks peer join/leave.

## Files involved

| File | Role |
|---|---|
| [controllers/media/media_controller.js](../../../controllers/media/media_controller.js) | Mounts `/stream` → `stream_controller.js` and `/input` → `input_controller.js` under `/media`. |
| [controllers/media/input_controller.js](../../../controllers/media/input_controller.js) | Thin router: `GET /transport` → `inputService.getTransportInfo()`. |
| [controllers/media/stream_controller.js](../../../controllers/media/stream_controller.js) | Thin router: room lifecycle REST routes → `stream_services` handlers. |
| [services/media_services/input_services.js](../../../services/media_services/input_services.js) | Transport info stub + WebSocket signaling server (`attachSignalingServer`). |
| [services/media_services/stream_services.js](../../../services/media_services/stream_services.js) | Room lifecycle: in-memory `Map`, host/guest, participantToken, 30-min TTL. |
| [services/media_services/media_services.js](../../../services/media_services/media_services.js) | Orchestration entry point; re-exports stream/input services. |
| [server.js](../../../server.js) | Express bootstrap; attaches the WS signaling server after `app.listen`. |

## Current state

- **REST room lifecycle** exists: create/join/get/leave rooms (see API contract below).
- **`GET /media/input/transport`** is a stub returning:
  ```json
  { "transport": "webrtc-data-channel", "direction": "guest-to-host", "serverRelayed": false, "hostInjection": "host-agent" }
  ```
- **WebSocket signaling is implemented** in `input_services.js` (`attachSignalingServer`), wired into `server.js` after `app.listen`. Endpoint: `ws://<host>:<port>/media/input/signaling?roomCode=XXXXXX&token=<participantToken>`. Relays `offer`/`answer`/`ice-candidate`, sends `connected`/`peer-left`/`error`, 30 s heartbeat ping/pong, ICE config from env (`STUN_URLS`, `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIALS`).
- **Frontend** lives in a separate repository (GitHub Pages) — out of scope here.

## Data model

Rooms are stored in an in-memory `Map` in `stream_services.js` (no database — state is wiped on restart):

```js
{
    roomCode: 'K7M2X9',            // 6 chars, alphabet ABCDEFGHJKLMNPQRSTUVWXYZ23456789
    host: { displayName: string, token: string },   // token = 32-byte hex
    guest: { displayName: string, token: string } | null,
    createdAt: number,              // epoch ms
    updatedAt: number               // epoch ms; room expires after 30 min idle
}
```

- `createRoom({ displayName })` → returns room + `role: 'host'` + `participantToken`.
- `joinRoom({ roomCode, displayName })` → returns room + `role: 'guest'` + `participantToken`.
- `getRoom({ roomCode, participantToken })` → validates token, returns room + role.
- `leaveRoom({ roomCode, participantToken })` → host leaves = room deleted; guest leaves = guest slot freed.

## API contract

### REST (existing, unchanged)

| Method | Path | Body / Headers | Response |
|---|---|---|---|
| GET | `/media/stream/rooms` | — | `200 { status:'success', rooms: [{ roomCode, status, host, guest, hasPassword, createdAt, updatedAt }] }` |
| POST | `/media/stream/rooms` | `{ displayName, password }` | `201 { status:'success', roomCode, role:'host', participantToken, ... }` |
| POST | `/media/stream/rooms/:roomCode/join` | `{ displayName, password }` | `200 { status:'success', role:'guest', participantToken, ... }` |
| GET | `/media/stream/rooms/:roomCode` | header `x-participant-token` | `200 { status:'success', ...room, role }` |
| POST | `/media/stream/rooms/:roomCode/leave` | header `x-participant-token` | `200 { status:'success', roomCode, closed }` |
| GET | `/media/input/transport` | — | `200 { status:'success', transport, direction, serverRelayed, hostInjection }` |

Error responses: `{ status: 'error', message: '...' }` with codes `400` (bad input), `403` (invalid token / incorrect room password), `404` (room not found/expired), `409` (room full).

**Room passwords:** every room requires a password (4–64 chars) at creation; guests must supply it when joining. The password is stored in memory only and is never exposed by any endpoint (`publicRoom`/`publicRoomListing` omit it; the listing exposes only a `hasPassword` flag).

### WebSocket signaling (to be implemented)

**Endpoint:** `ws://<host>:<port>/media/input/signaling?roomCode=XXXXXX&token=<participantToken>`

**Client → server:**

- `{ "type": "offer", "sdp": "..." }`
- `{ "type": "answer", "sdp": "..." }`
- `{ "type": "ice-candidate", "candidate": { ... } }`

**Server → client:**

- `{ "type": "connected", "role": "host" | "guest", "peer": "guest" | "host" }`
- `{ "type": "offer", "from": "guest", "sdp": "..." }`
- `{ "type": "answer", "from": "host", "sdp": "..." }`
- `{ "type": "ice-candidate", "from": "host" | "guest", "candidate": { ... } }`
- `{ "type": "peer-left" }`
- `{ "type": "error", "message": "..." }`

**Flow:** guest connects → host connects → server notifies both → guest creates offer, sends → server relays to host → host answers → server relays → both exchange ICE candidates.

**Test page (`ai/features/remote-input/test-input-page.html`, served at `GET /test-input`):** the guest is the offerer — on WebSocket open it creates the `input` data channel, calls `pc.createOffer()`, and sends `{ type: 'offer', sdp }` over the signaling WS. The host waits for the offer, sets remote description, answers, and receives the channel via `ondatachannel`. Input capture (keyboard/mouse/gamepad) is polled per frame and sent over the data channel only when the state changes; both sides send and receive.

**Auto-reconnect (test page only):** after the first successful WebSocket connection, the page sets `autoReconnect = true`. On `ws.onclose` it schedules a reconnect attempt every 5 s (`RECONNECT_DELAY_MS`) until the connection has been down for more than 30 minutes (`RECONNECT_TIMEOUT_MS`), after which it stops and logs that auto-reconnect gave up. Pressing the **Disconnect** button cancels auto-reconnect (`cancelReconnect()`) and closes everything; a later manual Connect starts a fresh auto-reconnect cycle.

## Implementation plan (signaling)

1. **Install `ws`** (`npm install ws`).
2. **Extend `stream_services.js`:** export `authenticateParticipant(roomCode, token)` → returns `{ role, room }` or `null`. Reuses existing participant tokens — no new auth system.
3. **Extend `input_services.js`:** add `attachSignalingServer(httpServer)`:
   - `new WebSocketServer({ noServer: true })`; handle `httpServer.on('upgrade')` for paths starting with `/media/input/signaling`.
   - Parse `roomCode` + `token` from query; authenticate via `authenticateParticipant`; on failure write `HTTP/1.1 401 Unauthorized` and destroy socket.
   - On connection: store socket in `Map<roomCode, { host: ws|null, guest: ws|null }>`; send `{ type:'connected', role, peer }` to the new socket; notify peer.
   - On message: parse JSON; validate `type` ∈ `['offer','answer','ice-candidate']`; relay to peer with `from` = sender's role; if no peer, send `{ type:'error', message:'Peer not connected' }`.
   - On close: remove socket; notify peer `{ type:'peer-left' }`; delete channel if empty.
   - Heartbeat: `setInterval` ping every 30 s; terminate sockets with no pong within 5 s.
4. **Wire into `server.js`:** after `app.listen`, call `inputService.attachSignalingServer(server)`.
5. **ICE config:** structure as a function reading env vars (`STUN_URLS`, `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIALS`) so future TURN support is config-only. LAN-only for now (host candidates suffice).

## Conventions (mandatory)

- **CommonJS only** — `require`/`module.exports`, never ESM.
- **`@root` alias** for cross-directory imports: `require('@root/services/media_services/input_services')`. Never `../` across layers.
- **Controllers stay thin** — all logic and validation in services; pure helpers in `utils/helpers/`.
- **Response format fixed:** `{ status: 'success', ... }` / `{ status: 'error', message: '...' }`.
- **HTTP codes:** `400` bad input, `403` forbidden, `404` not found, `409` conflict.
- **Validate early, return immediately** (early-return style). Trim strings; uppercase room codes before lookup.
- **No database.** State is in-memory; flag persistence needs to the user before implementing.

## Verification

No automated tests exist. Verify by running the server and exercising endpoints:

```bash
npm start
# REST smoke test
curl -X POST http://localhost:3000/media/stream/rooms -H 'Content-Type: application/json' -d '{"displayName":"Host"}'
curl -X POST http://localhost:3000/media/stream/rooms/<CODE>/join -H 'Content-Type: application/json' -d '{"displayName":"Guest"}'
curl http://localhost:3000/media/input/transport
# WS test: connect two ws clients with roomCode + token and exchange offer/answer/ice-candidate
```

## Known pitfalls

- WS upgrade is **not** subject to CORS — token auth is the only gate.
- Only SDP/ICE message types may be relayed; never relay arbitrary payloads.
- Room TTL (30 min) applies to REST lifecycle; WS channels are cleaned up on socket close.
- Future: rate limiting, message size caps, TURN/relay fallback, multi-peer support.
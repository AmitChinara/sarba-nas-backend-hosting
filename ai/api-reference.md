# API Reference

All endpoints accept and return JSON. Bodies are parsed with `express.json()`.

## Generic

### `GET /generic/health`

Health check. Always returns `200` in practice (the try/catch fallback is unreachable for this handler).

```json
{ "status": "healthy" }
```

## Bingo game (`/games/bingo`)

### `POST /games/bingo/set-user-name`

Validates and echoes back a player name. Currently stateless — it does not store the name anywhere.

**Request**
```json
{ "userName": "Alice" }
```

**Response `200`**
```json
{ "status": "success", "userName": "Alice" }
```

**Errors** — `400` if `userName` is missing, not a string, or blank:
```json
{ "status": "error", "message": "User name is required" }
```

### `GET /games/bingo/get-room-code`

Creates a new room with a unique 6-character uppercase alphanumeric code and registers the first player.

> Note: the handler reads `req.body.userName`, but this is a `GET` route — clients must send a JSON body (or the request will fail validation with `400`).

**Request**
```json
{ "userName": "Alice" }
```

**Response `200`**
```json
{ "status": "success", "roomCode": "X7K2P9", "player1": "Alice" }
```

**Errors** — `400` if `userName` is missing/invalid.

### `POST /games/bingo/join-room`

Adds a second player to an existing room.

**Request**
```json
{ "roomCode": "x7k2p9", "userName": "Bob" }
```

`roomCode` is normalized with `.trim().toUpperCase()` before lookup.

**Response `200`**
```json
{
  "status": "success",
  "roomCode": "X7K2P9",
  "player1": "Alice",
  "player2": "Bob"
}
```

**Errors**
- `400` — missing/blank `roomCode` (`"Room code is required"`) or `userName` (`"User name is required"`)
- `404` — no room with that code (`"Invalid room code"`)
- `409` — room already has two players (`"Room is already full"`)

### `POST /games/bingo/start-game`

Starts a game in a room. Requires both players to be present.

**Request**
```json
{ "roomCode": "X7K2P9" }
```

**Response `200`**
```json
{
  "status": "success",
  "message": "Game started successfully between Alice and Bob",
  "roomCode": "X7K2P9"
}
```

**Errors**
- `400` — missing/blank `roomCode`, or only one player in the room (`"Waiting for second player"`)
- `404` — no room with that code (`"Invalid room code"`)

## Media (`/media`)

Room lifecycle for remote-play streaming/input sharing. See [features/remote-input/](./features/remote-input/) for the full feature docs.

### `GET /media/stream/rooms`

Lists all active (non-expired) rooms. Never exposes tokens or passwords.

**Response `200`**
```json
{ "status": "success", "rooms": [ { "roomCode": "K7M2X9", "status": "waiting", "host": "Host", "guest": null, "hasPassword": true, "createdAt": 1798707920722, "updatedAt": 1798707920722 } ] }
```

### `POST /media/stream/rooms`

Creates a room; caller becomes the host. A password (4–64 chars) is required — guests must supply it to join.

**Request**
```json
{ "displayName": "Host", "password": "secret123" }
```

**Response `201`**
```json
{ "status": "success", "roomCode": "K7M2X9", "role": "host", "participantToken": "<32-byte hex>", "host": "Host", "guest": null, "status": "waiting", "createdAt": 1798707920722, "updatedAt": 1798707920722 }
```

**Errors** — `400` (display name not 2–24 chars, password not 4–64 chars)

### `POST /media/stream/rooms/:roomCode/join`

Joins an existing room as guest. The room password is required.

**Request**
```json
{ "displayName": "Guest", "password": "secret123" }
```

**Response `200`** — `{ status: 'success', role: 'guest', participantToken, ...room }`

**Errors** — `400` (bad display name / same as host), `403` (incorrect room password), `404` (room not found/expired), `409` (room full)

### `GET /media/stream/rooms/:roomCode`

Returns room details. Requires header `x-participant-token`.

**Response `200`** — `{ status: 'success', ...room, role }`

**Errors** — `403` (invalid token), `404` (room not found/expired)

### `POST /media/stream/rooms/:roomCode/leave`

Leaves a room. Requires header `x-participant-token`. Host leaving deletes the room.

**Response `200`** — `{ status: 'success', roomCode, closed }`

**Errors** — `403` (invalid token), `404` (room not found/expired)

### `GET /media/input/transport`

Transport info stub for controller input sharing.

**Response `200`**
```json
{ "status": "success", "transport": "webrtc-data-channel", "direction": "guest-to-host", "serverRelayed": false, "hostInjection": "host-agent" }
```

### WebSocket signaling — `ws://<host>:<port>/media/input/signaling?roomCode=XXXXXX&token=<participantToken>`

Relays WebRTC SDP/ICE between host and guest. The backend never sits in the real-time input path.

- **Client → server:** `{ type: 'offer' | 'answer', sdp }`, `{ type: 'ice-candidate', candidate }`
- **Server → client:** `{ type: 'connected', role, peer }`, `{ type: 'offer' | 'answer', from, sdp }`, `{ type: 'ice-candidate', from, candidate }`, `{ type: 'peer-left' }`, `{ type: 'error', message }`
- **Auth:** `roomCode` + `token` query params validated against the rooms Map; failed upgrade returns HTTP `401`.
- **Heartbeat:** server pings every 30 s; sockets that don't pong are terminated.
- Only `offer`, `answer`, `ice-candidate` are relayed; anything else gets an `error` message.

### `GET /test-input`

Serves the remote-input test page (`ai/features/remote-input/test-input-page.html`) — a static HTML page with gamepad/keyboard/mouse capture and peer-to-peer input display, usable from any device on the LAN.

## Response format rules

- Success: `{ "status": "success", ... }`
- Error: `{ "status": "error", "message": "<human-readable>" }`
- HTTP codes used: `200`, `400` (bad input), `404` (not found), `409` (conflict), `500` (server error fallback)
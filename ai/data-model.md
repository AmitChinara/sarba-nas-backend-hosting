# Data Model

## Storage

There is **no database**. All state lives in a module-level array in
`services/game_services/bingo_services.js`:

```js
const data = [];
```

Because it is module-scoped, it is shared across all requests in a single process and is **wiped on every server restart**. There is no eviction — rooms are never removed, so the array grows unbounded.

## Room object

```js
{
  roomCode: "X7K2P9",   // 6 chars, A-Z + 0-9, uppercase, unique
  userName1: "Alice",   // first player (trimmed string)
  userName2: ""         // second player; "" until someone joins
}
```

## Room code generation

`utils/helpers/bingo_helpers.js` → `generateUniqueRoomCode(data)`:

- Character set: `ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789` (36 chars)
- Length: 6
- Generated randomly, then checked against `isRoomCodeAvailable(data, code)` (linear scan of `data`) until unique.

## Player lifecycle

```mermaid
stateDiagram-v2
    [*] --> RoomCreated: get-room-code (player1 set)
    RoomCreated --> RoomFull: join-room (player2 set)
    RoomCreated --> RoomCreated: join-room rejected (404/409)
    RoomFull --> GameStarted: start-game
```

- A room is created with exactly one player (`userName1`).
- `userName2` starts as `""`; `join-room` fills it and returns `409` if it is already set.
- `start-game` requires `userName2` to be truthy.

## Helper functions (`bingo_helpers.js`)

| Function | Purpose |
|---|---|
| `generateUniqueRoomCode(data)` | Generates a code not already in `data` |
| `isRoomCodeAvailable(data, roomCode)` | Returns `false` for empty codes; otherwise checks uniqueness |
| `linkUserToRoom(data, roomCode, userName2)` | Finds the room and sets `userName2` |
| `getRoomDetails(data, roomCode)` | Finds and returns a room by code (currently unused by services) |

## Media rooms (`stream_services.js`)

In-memory `Map<roomCode, room>` where a room is:

```js
{
  roomCode: 'K7M2X9',
  host: { displayName, participantToken },
  guest: { displayName, participantToken } | null,
  password: string,          // required at creation (4–64 chars); guests must supply it to join
  status: 'waiting' | 'connected' | 'closed',
  createdAt, updatedAt
}
```

- `participantToken` is a 32-byte hex string used for REST header auth (`x-participant-token`) and WebSocket query-param auth.
- `password` is stored in plaintext in memory (never exposed via any API — `publicRoom`/`publicRoomListing` omit it). Wrong password on join → `403`.
- Rooms expire after 24 h (`ROOM_TTL_MS`); expired rooms are swept lazily on access.
- Host leaving deletes the room; guest leaving sets `guest = null` and `status = 'waiting'`.

## Signaling channels (`input_services.js`)

In-memory `Map<roomCode, { host: ws|null, guest: ws|null }>` tracking live WebSocket peers per room. Entries are created on successful upgrade and cleaned up on disconnect.

## If persistence is added later

The natural migration path is to replace the `data` array with a store (e.g., SQLite, Redis, or MongoDB) while keeping the same room object shape and the helper function signatures, so services and controllers stay unchanged.
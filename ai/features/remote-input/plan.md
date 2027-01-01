# Plan: Remote Controller Input Sharing (Remote Play)

**Status:** Phase 1 — backend signaling | **Branch:** feature/backend-health-lobby | **Author:** AI assistant + user decisions

## 1. Goal

Share gamepad/keyboard/mouse input from one device connected to a room to another device in the same room, so the second device behaves as if the controller were directly connected.

- **Phase 1 (now):** local Wi-Fi LAN.
- **Phase 2 (future):** internet hosting — server coordinates input sharing over the internet.

## 2. Current state

| Piece | Status |
|---|---|
| `/media/stream` room lifecycle | ✅ exists — host/guest, participantToken, 30-min TTL, in-memory `Map` in `stream_services.js` |
| `/media/input` | ⚠️ stub — `GET /transport` returns `{ transport: 'webrtc-data-channel', direction: 'guest-to-host', serverRelayed: false, hostInjection: 'host-agent' }` |
| Signaling | ❌ none — this plan builds it |
| Frontend | separate repo (GitHub Pages) — out of scope here |

## 3. Architectural decisions (user-approved)

| Decision | Choice | Rationale |
|---|---|---|
| Signaling transport | **WebSocket (`ws`)** | Lightweight, low latency, ping/pong heartbeats; no polling overhead |
| Input direction | **guest→host** for v1 | Matches existing stub; design allows bidirectional later |
| ICE/TURN scope | **LAN-only now, TURN-ready config** | Host candidates suffice on LAN; env-var-driven config lets TURN be added later without code changes |
| Server relay fallback | **Future concern** | P2P is reliable on LAN; relay adds complexity for little v1 benefit |

## 4. Architecture

```mermaid
graph LR
    G[Guest device<br/>browser + Gamepad API] -->|WebRTC data channel<br/>input events| H[Host device<br/>injects into game]
    G -->|WS signaling<br/>SDP / ICE| S[Backend<br/>signaling server]
    H -->|WS signaling<br/>SDP / ICE| S
    S -->|room lifecycle<br/>REST| R[stream_services<br/>rooms Map]
```

The backend **never sits in the real-time input path** (per the stub's design comment). It only:

1. Authenticates participants (`roomCode` + `participantToken`).
2. Relays SDP offers/answers and ICE candidates between host and guest.
3. Tracks peer join/leave and cleans up channels.

## 5. Problems, strategies, and decisions

### 5.1 Signaling transport

- **Options:** REST polling (latency + polling complexity), WebSocket (chosen), Socket.IO (heavier, reconnection built in).
- **Decision:** `ws` in `noServer` mode, upgrade path `/media/input/signaling`.

### 5.2 Authentication

- WS upgrade carries `roomCode` + `token` as query params, validated against the `stream_services` rooms Map (host/guest token match).
- **Decision:** reuse existing participant tokens — no new auth system. Reject upgrade (HTTP 401) on failure.

### 5.3 NAT traversal / ICE

- **LAN:** host candidates suffice; no STUN/TURN needed. mDNS candidates may help in some browsers.
- **Internet (future):** STUN (public servers) + TURN (self-hosted, e.g., coturn) required.
- **Decision:** structure ICE config as a function reading env vars (`STUN_URLS`, `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIALS`) so future TURN support is config-only.

### 5.4 Input event semantics & latency

- Gamepad events fire at ~60–250 Hz; keyboard/mouse are event-driven.
- **Strategy:** send discrete events over a **reliable ordered** data channel (ordering matters for keyboard/mouse). For gamepad, optionally send "latest state" snapshots per frame to avoid event backlog.
- Timestamp each event client-side; host can detect drift.
- **Decision:** reliable ordered channel for v1; unreliable/unordered optimization is a later tuning step.

### 5.5 Connection lifecycle & reconnection

- ICE restart on failure; WS reconnect with exponential backoff on client.
- **Server:** ping/pong heartbeat (30 s), terminate dead sockets; on close, notify peer `peer-left`.
- Room TTL (30 min) applies to REST lifecycle; WS channels are cleaned up on socket close.

### 5.6 Security

- Tokens are 32-byte hex, validated server-side.
- WS messages are JSON-validated; only allowed types accepted; no arbitrary payload relay (SDP/ICE only).
- CORS already handled for REST; WS upgrade is not subject to CORS but token auth covers it.
- **Future:** rate limiting, message size caps.

### 5.7 More than 2 players / multiple controllers (future)

- Current room model is host+guest. Multi-peer would need a mesh or a "controller hub" model. Out of scope; design keeps room-scoped 1:1 channels so it can extend.

### 5.8 Future internet hosting

- TURN server deployment (coturn), auth hardening, HTTPS/WSS required (mixed content), possibly relay fallback for asymmetric NAT.

## 6. API contract

### REST (existing, unchanged)

- `GET /media/input/transport`

### WebSocket: `ws://<host>:<port>/media/input/signaling?roomCode=XXXXXX&token=<participantToken>`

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

**Flow:** guest connects → host connects → server notifies both → guest creates offer, sends → server relays to host → host answers → server relays → both exchange ICE.

## 7. Phases

| Phase | Scope | Status |
|---|---|---|
| 1 | Backend WS signaling + integration + KB update + smoke test | **in progress** |
| 2 | Frontend: WebRTC data channel, Gamepad API capture, host injection | separate repo |
| 3 | TURN, relay fallback, internet hosting, multi-peer | future |

## 8. Todo tracking

Tracked in the session todo list:

| Todo | Depends on | Status |
|---|---|---|
| `plan-remote-input` — write this plan | — | done |
| `implement-signaling` — WS signaling server + integration | plan-remote-input | pending |
| `update-kb` — reflect changes in `ai/` docs | plan-remote-input | pending |
| `smoke-test` — exercise endpoints with curl/WS client | implement-signaling | pending |

## Related documentation

- Feature business overview: [remote-input.business.md](./remote-input.business.md)
- Feature technical skill file: [remote-input.skill.md](./remote-input.skill.md)
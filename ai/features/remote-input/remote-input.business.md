# Remote Controller Input Sharing (Remote Play) — Business Overview

> **Non-technical document.** This file explains what the feature is, who uses it, and how it works from the user's point of view. It contains no code, endpoints, or schemas. For technical details, see [remote-input.skill.md](./remote-input.skill.md).

## What is this feature?

Remote Play lets two people share a game controller (or keyboard/mouse) across two devices. One person — the **host** — runs the game on their device. The other person — the **guest** — connects from a different device and their controller/keyboard/mouse inputs are sent to the host's device, so the game behaves as if the controller were plugged directly into it.

Think of it like a wireless controller extension: the guest's gamepad becomes a virtual controller for the host's game session.

## Who uses it?

| Person | Role | What they do |
|---|---|---|
| **Host** | The player running the game | Creates a room, shares the room code with the guest, and receives input from the guest's controller. The game on the host device reacts to the guest's inputs. |
| **Guest** | The remote controller operator | Joins the room with the code, connects their controller (gamepad, keyboard, mouse), and their inputs are transmitted to the host. |

Both users need:

- A browser (the frontend lives in a separate repository, hosted on GitHub Pages).
- A device with a gamepad, keyboard, or mouse.
- For Phase 1: both devices on the **same local Wi-Fi network** (LAN).

## How it works (user perspective)

1. **Host creates a room.** The host opens the app, creates a game room, and receives a short room code (e.g., `K7M2X9`) plus a private participant token.
2. **Guest joins.** The guest enters the room code and their display name. They receive their own participant token.
3. **Connection is set up.** Both devices connect to the backend, which introduces them to each other. The two devices then negotiate a direct peer-to-peer connection (WebRTC) — the backend only helps them find each other; it never touches the actual game input.
4. **Input flows.** Once connected, the guest's controller/keyboard/mouse events travel directly to the host's device over the peer-to-peer channel. The host's browser injects them into the running game.
5. **Disconnection.** If either device disconnects, the other is notified. Rooms expire automatically after 30 minutes of inactivity.

## Use cases

### UC-1: Two-player couch gaming over Wi-Fi
Two friends are in the same house. One plays on the living-room TV (host); the other uses a controller from the bedroom (guest). The guest's controller acts as a second controller for the host's game.

### UC-2: Remote controller for a hard-to-reach setup
The game runs on a device in another room or a media setup the player can't comfortably reach. The player uses a controller from a nearby device instead of walking over.

### UC-3: Accessibility / alternative input
A player who cannot use a standard gamepad can use keyboard or mouse input from a different device, sent to the host's game session.

### UC-4: Multiple controllers (future)
The current design supports one host and one guest (one shared controller). A future phase will explore multiple controllers and multiple peers per room.

## Capabilities (current scope)

- **Room lifecycle:** create, join, view, and leave rooms with short room codes.
- **Participant authentication:** each participant gets a private token; only valid participants can connect.
- **Signaling coordination:** the backend introduces the two devices so they can build a direct peer-to-peer connection.
- **Input direction:** guest → host (the guest's controller drives the host's game). The design allows the reverse direction later.
- **Automatic cleanup:** rooms and connections expire when unused or when a device disconnects.

## Limitations (current phase)

- **LAN only.** Both devices must be on the same local network. Internet play requires future work (TURN relay servers, HTTPS/WSS).
- **One guest per room.** The room model is strictly host + guest.
- **No server-side input relay.** If the peer-to-peer connection fails, there is no fallback that routes input through the server (planned for a future phase).
- **Frontend is separate.** The actual controller capture, WebRTC data channel, and game injection live in the frontend repository — this backend only coordinates the connection.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| Phase 1 | Backend signaling coordination (this repository) | In progress |
| Phase 2 | Frontend: controller capture, peer-to-peer data channel, game injection | Separate repository |
| Phase 3 | Internet hosting: TURN relay servers, input relay fallback, multi-peer rooms | Future |
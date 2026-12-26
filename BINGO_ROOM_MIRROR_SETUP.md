# Bingo room mirror setup

The room feature is an optional board mirror. The Bingo game remains local in each browser; losing the NAS connection only pauses debugger visibility.

## NAS backend

1. Deploy this backend on the NAS and keep it reachable only inside your Tailscale network.
2. Configure Tailscale Serve to provide an HTTPS URL for the backend. Do not expose it with Tailscale Funnel or a public reverse proxy.
3. Add this variable to the backend process environment or its private .env file:

   BINGO_DEBUGGER_SECRET=<long-random-secret>

   Keep this value private. Never commit the real secret to GitHub or put it in the family frontend.
4. Restart the backend after setting the variable.

The server currently stores rooms and latest board snapshots in memory. Restarting the backend clears active rooms.

## GitHub Pages frontend

Edit js/config.js on the feature branch and set API_BASE_URL to the NAS Tailscale Serve HTTPS URL, with no trailing slash. The public index.html intentionally does not load this configuration and never contacts the NAS.

Family players open lobby.html, enter a username, create/join a room, share the room code, then select Enter Bingo. The resulting family.html board is the same normal Bingo UI and syncs snapshots in the background.

The debugger opens debugger.html, selects Connect room, and enters the room code plus the private BINGO_DEBUGGER_SECRET. Only that page contains the Flip control. The backend also checks the fixed debugger username ZendaCroX and the secret before returning another player's board.

## Network and browser notes

- GitHub Pages is HTTPS, so the NAS endpoint must also be HTTPS; a plain HTTP Tailscale IP will be blocked as mixed content by browsers.
- The backend CORS allowlist includes https://amitchinara.github.io.
- Each room participant receives a random player token. Board updates require that token.
- Board syncing is best-effort and retries periodically. Gameplay does not wait for it.
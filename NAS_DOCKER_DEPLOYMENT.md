# NAS Docker deployment

The backend is packaged as a Docker image. The NAS only needs the image tar,
this Compose file, and a private `.env` file; it does not need the Node.js
source tree or a separately installed Node.js runtime.

## 1. Check the NAS CPU architecture

On the NAS, run:

```sh
uname -m
```

Use the matching Docker platform when building on the PC:

- `x86_64` -> `linux/amd64`
- `aarch64` -> `linux/arm64`

## 2. Build the image on the PC

From the backend repository root, after checking out
`feature/backend-health-lobby` and pulling the latest changes:

For an x86_64 NAS:

```sh
docker buildx build --platform linux/amd64 --load -t bingo-backend:1.0 .
docker save -o bingo-backend.tar bingo-backend:1.0
```

For an ARM64 NAS, replace `linux/amd64` with `linux/arm64`.

Transfer only these deployment artifacts to a folder on the NAS:

- `bingo-backend.tar`
- `compose.yaml`
- A real `.env` file created from `.env.example`

Do not transfer or commit the real `.env` file. It contains the debugger secret.

## 3. Prepare the NAS deployment folder

In the NAS folder containing those files, create `.env` from the example
and set `BINGO_DEBUGGER_SECRET` to a long random value. Keep this secret
private; it must never be placed in frontend JavaScript or Git.

Load and start the image:

```sh
docker load -i bingo-backend.tar
docker compose up -d
docker compose ps
docker compose logs -f bingo-backend
```

The container listens on port 3000 internally. Compose publishes it only on
NAS loopback (127.0.0.1), so it is not directly exposed to the LAN.

## 4. Configure Tailscale Serve on the NAS

After the container is healthy, configure Tailscale Serve on the NAS to proxy
its tailnet-only HTTPS hostname to the local backend port 3000. Do not use
Tailscale Funnel.

The final frontend API URL must use the NAS MagicDNS HTTPS hostname, not the
Tailscale IPv4 address: Tailscale HTTPS certificates are issued for the
hostname. Once the NAS hostname is confirmed, update the online frontend
branch's `js/config.js` to that URL (without a trailing slash).

## 5. Verify

From a device connected to the same tailnet, open:

```
https://YOUR-NAS-MAGICDNS-HOSTNAME/generic/health
```

Expected response:

```json
{"status":"healthy"}
```

Then test create room, join room, board sync, and debugger feed from two
devices. Restarting the backend container clears active rooms because room
state is currently held in memory.

## Operational notes

- `restart: unless-stopped` restarts the container after a process/container
  exit and starts it again after a NAS/Docker restart, unless it was manually
  stopped.
- The Docker health check reports an unhealthy backend but Docker's standard
  restart policy does not restart a container solely because it is unhealthy.
- The backend currently stores rooms and board snapshots in memory. Do not
  restart/redeploy during a game; active rooms are lost on process restart.
- To deploy a new version, build and transfer a new image tar, load it, then
  run `docker compose up -d` from the deployment folder.

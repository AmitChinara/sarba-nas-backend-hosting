# AI Knowledge Base — sarba-nas-backend-hosting

This folder is a knowledge base for AI assistants and developers working on this repository. **Start with [agent.md](./agent.md)**, which contains the operating instructions for AI sessions, then drill into the topic you need.

## Contents

| Document | Purpose |
|---|---|
| [agent.md](./agent.md) | **Read first.** Index of the KB: rules, task→file graph, and workflows for AI agents |
| [knowledge-graph.md](./knowledge-graph.md) | Task→doc→file graph with diagrams — read only what your task needs |
| [overview.md](./overview.md) | What the project is, tech stack, and how to run it |
| [architecture.md](./architecture.md) | Layered structure, request flow, and module-alias conventions |
| [api-reference.md](./api-reference.md) | Every HTTP endpoint with request/response shapes and error codes |
| [data-model.md](./data-model.md) | In-memory room state, room codes, and player lifecycle |
| [conventions.md](./conventions.md) | Coding patterns, validation style, and response format rules |
| [file-map.md](./file-map.md) | Annotated map of every source file |

## Quick facts

- **Runtime:** Node.js, CommonJS (`"type": "commonjs"` in package.json)
- **Framework:** Express 5
- **Entry point:** `server.js` → mounts `router.js` at `/`
- **Path alias:** `@root/*` maps to the repo root (via `module-alias` + `jsconfig.json`)
- **State:** In-memory array in `services/game_services/bingo_services.js` — **no database**, all state is lost on restart
- **Tests:** None configured (`npm test` is a placeholder)
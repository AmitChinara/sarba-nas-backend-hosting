# Agent Index — sarba-nas-backend-hosting

> **You are reading the index. Do not scan the repo.** Use the knowledge graph below to read only what your task requires.

## Project in one paragraph

Express 5 backend (Node.js, CommonJS) hosting a two-player Bingo room service. Layering: `router.js` → `controllers/` (thin) → `services/` (all logic) → `utils/helpers/` (pure functions). State is an in-memory array in `services/game_services/bingo_services.js` — no database, wiped on restart. Imports use the `@root` alias (repo root). No tests; verify with `curl` against a running server.

## Feature knowledge base

Each feature has a dedicated folder under [features/](./features/README.md) with two files:

- **`<feature>.business.md`** — non-technical: who uses the feature, how it works, use cases, capabilities, limitations, roadmap.
- **`<feature>.skill.md`** — technical: files involved, data shapes, API contracts, conventions, verification steps, pitfalls. A new agent should be able to work on a feature from its skill file alone.

| Feature | Business | Skill | Plan |
|---|---|---|---|
| Remote Controller Input Sharing (Remote Play) | [features/remote-input/remote-input.business.md](./features/remote-input/remote-input.business.md) | [features/remote-input/remote-input.skill.md](./features/remote-input/remote-input.skill.md) | [features/remote-input/plan.md](./features/remote-input/plan.md) |

## Knowledge graph — pick your path

| Task | Read | Then edit |
|---|---|---|
| Work on an existing feature | Its folder under [features/](./features/README.md) (business + skill) | The files listed in the skill file |
| New endpoint/feature | [api-reference.md](./api-reference.md), [conventions.md](./conventions.md) | `services/`, `controllers/`, `router.js` |
| New game module | [architecture.md](./architecture.md), [conventions.md](./conventions.md) | new files under `services/game_services/`, `controllers/`, `utils/helpers/` |
| Validation/response changes | [conventions.md](./conventions.md) | the service file only |
| Room/player state | [data-model.md](./data-model.md) | `bingo_services.js`, `bingo_helpers.js` |
| API contract fix | [api-reference.md](./api-reference.md) | the service file |
| Find a file | [file-map.md](./file-map.md) | — |
| Run/debug | [overview.md](./overview.md) | — |
| Restructure layers | [architecture.md](./architecture.md) | `router.js`, `server.js` |

Full graph with diagrams: [knowledge-graph.md](./knowledge-graph.md).

## Hard rules (always apply)

1. **CommonJS only** — `require`/`module.exports`, never ESM.
2. **`@root` alias** for all cross-directory imports: `require('@root/services/...')`. Never `../` across layers.
3. **Controllers stay thin** — logic and validation live in services; pure helpers in `utils/helpers/`.
4. **Response format is fixed:** success `{ status: 'success', ... }`, error `{ status: 'error', message: '...' }`. Codes: `400` bad input, `404` not found, `409` conflict.
5. **Validate early, return immediately** (early-return style). Trim strings; uppercase room codes before lookup.
6. **No database exists.** If a change needs persistence, flag it to the user first — never silently add a dependency.
7. **Update this knowledge base** if you add/change endpoints, files, or state.

## ⚠️ Knowledge base sync rule (mandatory)

**Whenever you create new files or make any changes to the code, you must also update this knowledge base (`ai/`) so other developers and future AI sessions know what happened.**

- **New file** → add it to [file-map.md](./file-map.md) (tree + notes table).
- **New/changed endpoint** → update [api-reference.md](./api-reference.md) (request/response/error shapes).
- **New/changed state or data shape** → update [data-model.md](./data-model.md).
- **New convention or pattern introduced** → record it in [conventions.md](./conventions.md).
- **Structural/layering change** → update [architecture.md](./architecture.md) and the diagrams in [knowledge-graph.md](./knowledge-graph.md).
- **New feature module** → add a row to the task→read table in this file and in [knowledge-graph.md](./knowledge-graph.md), and create a feature folder under [features/](./features/README.md) with `<feature>.business.md` and `<feature>.skill.md`.

A code change without a matching knowledge base update is **incomplete work**. Treat the KB update as part of the change itself, not an optional follow-up.

## Verify before claiming done

```bash
npm run dev   # or: node server.js
curl -s http://localhost:3000/generic/health
```

Then exercise the changed endpoint(s) with `curl`. There are no automated tests.

## Known pitfalls

- `GET /games/bingo/get-room-code` reads `req.body` — GETs must carry a JSON body.
- Room state is in-memory and unbounded (never evicted).
- `bingo_helpers.getRoomDetails` is currently unused.
- `.env` is gitignored — never commit secrets.
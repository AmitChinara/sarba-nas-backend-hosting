# Knowledge Graph

A map of **what you need for which task**. Read only the nodes you need — never scan the whole repo.

## Graph

```mermaid
graph LR
    AGENT[ai/agent.md<br/>INDEX — read first] --> KG[ai/knowledge-graph.md<br/>this file]
    KG --> T1{Task type?}
    T1 -->|New endpoint / feature| S1[services/ + controllers/ + router.js]
    T1 -->|Change validation / response| S2[conventions.md]
    T1 -->|Room / game state| S3[data-model.md]
    T1 -->|API contract / clients| S4[api-reference.md]
    T1 -->|Where is X?| S5[file-map.md]
    T1 -->|Run / debug| S6[overview.md]
    T1 -->|Architecture change| S7[architecture.md]

    S1 --> F1[controllers/bingo_controllers.js]
    S1 --> F2[services/game_services/bingo_services.js]
    S1 --> F3[utils/helpers/bingo_helpers.js]
    S3 --> F2
    S3 --> F3
```

## Task → read list (minimal)

| If your task is… | Read these docs | Then touch these files |
|---|---|---|
| Add a new API endpoint | `api-reference.md`, `conventions.md` | `services/…`, `controllers/…`, `router.js` |
| Add a new game/feature module | `architecture.md`, `conventions.md` | new `services/game_services/`, `controllers/`, `utils/helpers/` |
| Change validation or response shape | `conventions.md` | the relevant service file only |
| Change room/player state or codes | `data-model.md` | `bingo_services.js`, `bingo_helpers.js` |
| Fix an API contract bug | `api-reference.md` | the relevant service file |
| Locate a file or symbol | `file-map.md` | — |
| Run, debug, or smoke-test | `overview.md` | — |
| Restructure or add a layer | `architecture.md` | `router.js`, `server.js` |

## File dependency graph (who imports whom)

```mermaid
graph TD
    server[server.js] --> router[router.js]
    router --> gc[controllers/generic_controller.js]
    router --> gmc[controllers/game_controller.js]
    gc --> gs[services/generic_services.js]
    gmc --> bc[controllers/bingo_controllers.js]
    bc --> bs[services/game_services/bingo_services.js]
    bs --> bh[utils/helpers/bingo_helpers.js]
```

**Rule of thumb:** changes flow *down* this graph. A change in `bingo_helpers.js` may affect `bingo_services.js` and the API, but a change in `server.js` affects everything.

## Node index

| Node | What it answers |
|---|---|
| `ai/agent.md` | How to work in this repo (rules, workflow) — the index |
| `ai/knowledge-graph.md` | What to read for a given task — this file |
| `ai/overview.md` | What the project is, how to run it, limitations |
| `ai/architecture.md` | Layering, request flow, module-alias rules |
| `ai/api-reference.md` | Endpoint contracts, error codes |
| `ai/data-model.md` | Room state, codes, player lifecycle |
| `ai/conventions.md` | Validation, response format, naming |
| `ai/file-map.md` | Annotated file inventory |
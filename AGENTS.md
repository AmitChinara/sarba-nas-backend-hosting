# AGENTS.md — sarba-nas-backend-hosting

Auto-loaded context for AI agents working in this repository.

**Start here: read `ai/agent.md`.** It is the index for the repository knowledge base (`ai/`) and contains all operating rules, the task→file knowledge graph, hard conventions, and verification steps.

Key points:

- Use the knowledge graph in `ai/agent.md` / `ai/knowledge-graph.md` to read only the files your task requires — do not scan the repo.
- CommonJS only; `@root` imports for cross-directory requires; controllers stay thin; services hold all logic.
- Fixed response format: `{ status: 'success', ... }` / `{ status: 'error', message: '...' }`.
- No database — state is in-memory; flag persistence needs to the user before implementing.
- No automated tests — verify with `curl` against a running server.
- Update the `ai/` knowledge base when endpoints, files, or state change.
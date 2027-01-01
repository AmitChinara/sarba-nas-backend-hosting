# Copilot Instructions — sarba-nas-backend-hosting

This file is auto-loaded as context for Copilot sessions in this repository.

**Read `ai/agent.md` first.** It is the index for this repository's knowledge base and contains all operating rules, the task→file knowledge graph, hard conventions, and verification steps.

Follow it exactly:

- Do not scan the repo file-by-file; use the knowledge graph in `ai/agent.md` (and `ai/knowledge-graph.md` for diagrams) to read only what your task requires.
- CommonJS only; use `@root` imports; keep controllers thin; match the fixed `{ status: 'success' | 'error', ... }` response format.
- State is in-memory only — flag any persistence need to the user before implementing.
- Verify changes by running the server and exercising endpoints with `curl` (no automated tests exist).
- Update the `ai/` knowledge base when you add or change endpoints, files, or state.
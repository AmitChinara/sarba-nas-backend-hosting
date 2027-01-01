# Feature Knowledge Base

Each feature in this repository gets its own folder under `ai/features/` containing two files:

| File | Audience | Contents |
|---|---|---|
| `<feature>.business.md` | **Non-technical** — product owners, planners, agents doing requirements work | Who uses the feature, how it works from the user's perspective, use cases, capabilities, limitations, and future roadmap. No code, no endpoints, no schemas. |
| `<feature>.skill.md` | **Technical** — coding agents implementing or debugging the feature | Exact files involved, layering, data shapes, API contracts, conventions, verification steps, and known pitfalls. A new agent should be able to work on the feature from this file alone, without reading the source code. |
| `plan.md` | **Planning** — agents and developers scoping work | The feature's implementation plan: goals, decisions, architecture, API contract, phases, and todo tracking. References the business and skill files for details. |

## Rules

1. **One folder per feature** — `ai/features/<feature-name>/` (kebab-case).
2. **Both files must exist** for every feature folder.
3. **Keep them in sync with code.** Any change to a feature's endpoints, files, or state must update both the business file (if behavior changed) and the skill file (always).
4. **Start from here.** When working on a feature, read its folder first — it is the entry point for that feature's context.

## Features

| Feature | Business | Skill | Plan |
|---|---|---|---|
| Remote Controller Input Sharing (Remote Play) | [remote-input/remote-input.business.md](./remote-input/remote-input.business.md) | [remote-input/remote-input.skill.md](./remote-input/remote-input.skill.md) | [remote-input/plan.md](./remote-input/plan.md) |
# Sprints

Work on this project is organized into sprints. Each sprint folder is self-contained and disposable: when a sprint is done, it stays as a record but is not the source of truth for what's running.

The source of truth lives at the repo root: `PRD.md`, `pyproject.toml`, `main.py`, and the eventual `client/` and `server/` source trees. Sprint folders hold the *thinking*, *planning*, and *throwaway* — not the shipped code.

## Folder layout

```
sprints/
├── README.md            <- this file
├── sprint-01/
│   ├── ai/              <- detailed specs, task breakdowns, design notes (verbose, for AI agents)
│   ├── human/           <- compact summaries, status reports, decisions (terse, glanceable)
│   └── workspace/       <- prototypes, scratch, assets, drafts, throwaway code
├── sprint-02/
│   └── ...
```

## What goes where

### `ai/` — for AI agents
- Sprint goal and scope, fully expanded.
- Task breakdowns with file paths and acceptance criteria.
- Design notes, API sketches, data shapes.
- Open questions the AI should resolve or surface.
- Verbose context dumps. Token cost is fine here; precision is not.

### `human/` — for the human reviewer
- One-page sprint plan (goal, exit criteria, deliverables).
- Mid-sprint status (what shipped, what slipped, blockers).
- End-of-sprint report (what was built, what was learned, what's next).
- Each file should be readable in under 60 seconds.

### `workspace/` — everything else
- Prototypes that aren't yet shipped.
- Scratch notes, asset drafts, screenshots, exported recordings.
- Anything that helps the sprint but doesn't belong in `ai/` or `human/`.

## Sprint lifecycle

1. Create `sprint-NN/` with the three subfolders.
2. Drop the sprint plan into `human/plan.md` and the expanded brief into `ai/brief.md`.
3. Work happens; intermediate artifacts land in `workspace/`.
4. At sprint end, write `human/report.md` and (if the AI did substantial work) `ai/handoff.md` so the next sprint starts with full context.
5. Promote stable code/assets out of `workspace/` to the repo root. Leave the sprint folder as-is for history.

## Naming

- `sprint-01`, `sprint-02`, ... — zero-padded, sequential.
- No themes in the folder name; describe the goal in `human/plan.md`.

# Sprint 01 — Foundation

**Goal:** end-to-end skeleton. Telegram opens the Mini App, the app connects to our backend, and we've proven `initData` auth round-trips.

## Exit criteria
- [ ] Mini App opens inside Telegram via bot deep-link `t.me/<bot>?startapp=test`.
- [ ] Client renders a stub PixiJS canvas (any sprite, 60 FPS).
- [ ] Client opens a WebSocket to the FastAPI backend, sends `initData`, receives `{ok: true, player_id}`.
- [ ] Backend validates `initData` HMAC against bot token. Bad signatures rejected.
- [ ] One deploy each: client on Cloudflare Pages, backend on Fly.io. Both reachable from real mobile Telegram.

## Deliverables
- `client/` — Vite + TS + PixiJS scaffold, Telegram WebApp SDK loaded.
- `server/` — FastAPI app with `/ws` endpoint and `initData` validation. (Lives alongside the existing `main.py`; or `main.py` becomes its entry.)
- Bot registered with BotFather. Token in `.env` (gitignored).
- Two URLs documented in `human/report.md` at sprint end.

## Out of scope (this sprint)
- Game loop, mole spawning, scoring, rooms, multiplayer.
- Animations beyond a single static sprite.
- Audio, haptics, lobby UI, results screen.

## Risks to watch
- `initData` HMAC bugs that only show up on real mobile Telegram (test on iOS + Android, not just desktop).
- Fly.io WebSocket cold starts on free tier.

## Decision needed before starting
Confirm: **multiplayer is in scope** (PRD §11 open question 1). If not, this sprint and the PRD both shrink.

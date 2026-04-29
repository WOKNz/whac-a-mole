# Sprint 01 — AI Brief

> Read `PRD.md` (repo root) before this. This brief assumes that context.

## Sprint goal
Stand up the end-to-end skeleton: client opens in Telegram, connects to backend over WebSocket, backend validates `initData`. No gameplay yet — just plumbing that proves all four boundaries work (Telegram ↔ client, client ↔ server, server ↔ Bot API config, dev ↔ deployed prod).

## Why this sprint, not gameplay first
If `initData` validation, Telegram theme, viewport quirks, or WebSocket on the free hosting tier are broken, every later sprint is blocked. We discover infra problems with the cheapest possible app on top of them.

## Scope

### In
1. **Repo layout**
   - `client/` — TypeScript + Vite + PixiJS.
   - `server/` — FastAPI app. The existing `main.py` at the repo root becomes `server/main.py` (or stays at root and re-exports — pick one and document).
   - `.env.example` documenting required vars (`BOT_TOKEN`, `ALLOWED_ORIGIN`).
   - Root `README.md` updated with one-paragraph "how to run".

2. **Client scaffold**
   - Vite TS project. `npm create vite@latest client -- --template vanilla-ts`.
   - Add `pixi.js` as a dep.
   - Load Telegram WebApp SDK via `<script src="https://telegram.org/js/telegram-web-app.js">`.
   - On boot: call `Telegram.WebApp.ready()` and `Telegram.WebApp.expand()`. Apply `themeParams` to a CSS variable set.
   - Render a single sprite (any placeholder — a circle or a mole emoji as a `Text`) at center, animating idle (gentle bob) at 60 FPS.
   - Show `initData` length and the result of the WS handshake on screen as debug text.

3. **Server scaffold**
   - FastAPI app with two endpoints:
     - `GET /healthz` → `{"ok": true}`.
     - `WebSocket /ws` → expects first message `{"type":"hello","init_data":"<raw>"}`. Validates HMAC. Replies `{"type":"welcome","player_id":<telegram_user_id>}` or closes 4401 on bad sig.
   - `initData` validation per Telegram spec: parse query string, extract `hash`, sort remaining keys, compute HMAC-SHA256 with key = HMAC-SHA256(bot_token, "WebAppData"). Compare hex.
   - In-memory connection map keyed by `player_id`. No DB. No rooms yet.
   - Use `websockets` via FastAPI's native `WebSocket` — no separate lib needed.

4. **Bot setup**
   - Register a bot via @BotFather. Note the token (paste into `.env`, never commit).
   - Set Mini App URL via `/newapp` or `/myapps` to the deployed client URL.
   - Test deep-link: `t.me/<bot>?startapp=test` opens the Mini App.

5. **Deploy**
   - Client → Cloudflare Pages. Connect repo, build cmd `cd client && npm run build`, output `client/dist`.
   - Server → Fly.io. `fly launch` from `server/`, set `BOT_TOKEN` via `fly secrets set`. Verify WebSocket works through Fly's proxy.
   - Configure CORS / WS origin allowlist on the server to accept the Cloudflare Pages domain.

### Out
- Game loop, mole spawn, scoring, timer, grid.
- Rooms, lobbies, multiple players, score broadcast.
- Telegram `MainButton`, `BackButton`, `HapticFeedback` integration beyond a smoke test.
- Analytics, error reporting (Sentry), CI.
- Asset pipeline beyond a single placeholder sprite.

## Constraints
- Zero budget — only free tiers.
- Solo dev — minimize moving parts. No microservices, no Docker unless Fly.io requires it (it doesn't for Python).
- Lagless mandate kicks in next sprint, but don't pick anything in this sprint that obviously blocks it (e.g. don't put the server in a region 200ms from EU).

## Acceptance test (manual)
1. Open `t.me/<bot>?startapp=test` on a real iPhone running Telegram.
2. Mini App opens fullscreen, theme matches Telegram theme.
3. PixiJS canvas renders the placeholder sprite, idle animation visible, no jank.
4. Debug overlay shows: `initData length: <nonzero>`, `ws: welcome`, `player_id: <telegram numeric id>`.
5. Repeat on Android.
6. Tamper `initData` in devtools (desktop Telegram), reconnect → server closes WS with code 4401.

## Files expected to be created
- `client/package.json`, `client/vite.config.ts`, `client/tsconfig.json`
- `client/index.html`
- `client/src/main.ts` (boot, Telegram SDK, WS client, Pixi app init)
- `client/src/telegram.ts` (typed wrapper for `window.Telegram.WebApp`)
- `client/src/ws.ts` (WS client with reconnect stub)
- `client/src/render.ts` (Pixi app, placeholder sprite)
- `server/main.py` or top-level `main.py` (FastAPI app)
- `server/auth.py` (`initData` HMAC validation)
- `server/requirements` added to `pyproject.toml` (`fastapi`, `uvicorn[standard]`)
- `.env.example`
- `.gitignore` updated for `node_modules/`, `dist/`, `.env`, `__pycache__/`, `.venv/`
- `README.md` with run instructions

## Files expected to be edited
- `pyproject.toml` — add deps.
- `main.py` — either delete the stub or replace with the FastAPI entry.
- `README.md` — replace empty content with run instructions.

## Open questions for the AI agent to resolve or surface
1. Keep `main.py` at the repo root as the FastAPI entry, or move under `server/`? Recommendation: move under `server/` for clean client/server split. Document either choice in `README.md`.
2. Use `uv` (matches `.python-version` + `pyproject.toml` style) or `pip`? Recommendation: `uv` — it's already implied by the project shape.
3. Single Fly.io region or multi? Recommendation: single, EU (`fra` or `ams`) — most hackathon judges and the dev are likely in EU/US-East range. Defer multi-region.

## Done means
End-of-sprint, write `human/report.md` with:
- The two prod URLs (client + server).
- A 30-second screen recording link or path proving the acceptance test passed on a real phone.
- Anything that surprised us, captured in `ai/handoff.md` for sprint-02.

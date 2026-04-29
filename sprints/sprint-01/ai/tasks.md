# Sprint 01 — Task Breakdown

Order matters: each task unblocks the next. Don't parallelize until task 4.

## T1 — Repo restructure
- Create `client/` and `server/` directories.
- Move `main.py` → `server/main.py` (or decide to keep at root; document).
- Update `.gitignore`: `node_modules/`, `client/dist/`, `.env`, `__pycache__/`, `.venv/`, `*.pyc`.
- Add `.env.example` with `BOT_TOKEN=` and `ALLOWED_ORIGIN=`.

**Done when:** repo has the new layout, `git status` is clean, no committed secrets.

---

## T2 — Server: FastAPI + initData validation
- Add `fastapi` and `uvicorn[standard]` to `pyproject.toml`. `uv sync`.
- `server/auth.py`:
  - `validate_init_data(raw: str, bot_token: str) -> dict | None`
  - Parse query string, pop `hash`, sort remaining `k=v` pairs joined by `\n`, compute `HMAC-SHA256(secret_key, data_check_string)` where `secret_key = HMAC-SHA256("WebAppData", bot_token)`.
  - Return parsed user dict on success, `None` on mismatch.
- `server/main.py`:
  - `GET /healthz` → `{"ok": true}`.
  - `WebSocket /ws`:
    - On connect, await first message (timeout 5s).
    - Expect `{"type":"hello","init_data":"<raw>"}`.
    - On invalid: `await ws.close(code=4401)`.
    - On valid: send `{"type":"welcome","player_id":<int>}` and keep connection open (echo subsequent messages for now).
- Local run: `uv run uvicorn server.main:app --reload --port 8000`. Test `/healthz` with curl.

**Done when:** local FastAPI accepts a valid `initData` and rejects a tampered one. Unit test or one-off script proves both paths.

---

## T3 — Client: Vite + TS + Pixi scaffold
- `cd client && npm create vite@latest . -- --template vanilla-ts` (or scaffold by hand).
- `npm i pixi.js`.
- `client/index.html`:
  - Add `<script src="https://telegram.org/js/telegram-web-app.js"></script>` BEFORE the module script.
  - Set `<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">`.
  - Body has a `<div id="app">` and `<div id="debug">` for diagnostics.
- `client/src/telegram.ts`: typed wrapper exposing `webApp`, `initData`, `themeParams`, `ready()`, `expand()`. Guard for non-Telegram dev runs (return a mock).
- `client/src/render.ts`: Pixi `Application`, resize-to-window, render one placeholder sprite (a `Graphics` circle or `Text` "🐹"), animate y-bob at 60fps.
- `client/src/ws.ts`: open WS to `VITE_WS_URL` env, send `{type:"hello", init_data}` on open, log replies to `#debug`.
- `client/src/main.ts`: boot sequence — Telegram ready → expand → start render → open WS.

**Done when:** `npm run dev`, open in desktop browser with mocked initData, see Pixi sprite + debug overlay. WS gracefully fails when no server.

---

## T4 — Local end-to-end
- Run server on `:8000`, client on `:5173`.
- In client, set `VITE_WS_URL=ws://localhost:8000/ws` via `client/.env.local`.
- Use desktop Telegram's "Web app" testing or paste a real `initData` captured from a real session.
- Confirm: client connects, server replies `welcome`, debug overlay shows `player_id`.

**Done when:** full handshake works locally on desktop.

---

## T5 — Bot setup
- @BotFather → `/newbot` → name + username → save token.
- `/newapp` (or `/myapps`) → set short name, description, photo (placeholder ok), Web App URL = (will fill in after T6).
- Save token to `server/.env` locally and to Fly secrets later.

**Done when:** bot exists, you have its token and username.

---

## T6 — Deploy server (Fly.io)
- `fly launch` from `server/` (or root, with a `fly.toml` pointing at the right Dockerfile/buildpack).
- Use Python buildpack or a minimal Dockerfile. Bind to `0.0.0.0:8080` (Fly default internal port).
- `fly secrets set BOT_TOKEN=... ALLOWED_ORIGIN=https://<pages-domain>` (placeholder, update after T7).
- Verify `https://<app>.fly.dev/healthz` returns ok.
- Verify WebSocket: `wscat -c wss://<app>.fly.dev/ws` (expect timeout-then-close on missing hello — that's success).

**Done when:** server reachable on `https://...fly.dev`, WSS works through Fly proxy.

---

## T7 — Deploy client (Cloudflare Pages)
- Push repo to GitHub.
- Cloudflare Pages → connect repo → build cmd `cd client && npm install && npm run build`, output `client/dist`.
- Set env var `VITE_WS_URL=wss://<app>.fly.dev/ws` in Pages project settings.
- Deploy. Verify the URL loads in a desktop browser.

**Done when:** client live at `https://<project>.pages.dev`.

---

## T8 — Wire BotFather → deployed client
- BotFather `/myapps` → set Web App URL = `https://<project>.pages.dev`.
- Test: open `t.me/<bot>?startapp=test` on iPhone Telegram. Mini App should open and complete the handshake.
- Update Fly secret `ALLOWED_ORIGIN` to the Pages domain. Restart Fly app.

**Done when:** real-device acceptance test from `human/plan.md` passes on iOS *and* Android.

---

## T9 — Tampered-initData rejection test
- Open Mini App in desktop Telegram (so devtools are accessible).
- In console, modify `Telegram.WebApp.initData` and trigger a reconnect.
- Confirm server closes with code 4401 and client surfaces the failure in the debug overlay.

**Done when:** auth bypass attempt is observably rejected.

---

## T10 — Sprint close
- Write `human/report.md`: URLs, screenshot/video link, surprises, next-sprint risks.
- Write `ai/handoff.md`: anything an AI agent picking up sprint-02 needs to know that isn't in code.
- If `main.py` location decision diverged from the brief's recommendation, note it in `README.md`.

**Done when:** sprint folder is closed; nothing in `workspace/` is load-bearing for what's deployed.

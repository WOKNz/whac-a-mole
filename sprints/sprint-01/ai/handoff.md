# Sprint 01 → 02 handoff (AI / future you)

> Fill after sprint 01. Anything the **code** does not say but the next sprint must know.

## Production shape

- **Client:** static build on Cloudflare Pages. Set `VITE_WS_URL=wss://<fly-app>.fly.dev/ws` in Pages env (not in git).
- **Server:** FastAPI on Fly, Docker build from **repo root** `Dockerfile` (not under `client/`). Secrets: `BOT_TOKEN`, `ALLOWED_ORIGIN` = exact Pages origin.
- **Entrypoint:** `server/main.py` (not root `main.py`).

## Auth / WebSocket

- First WS message: `{"type":"hello","init_data":"<raw from Telegram.WebApp.initData>"}`.
- Bad HMAC: close code **4401** (T9: use `window.whacReconnect()` in Desktop Telegram after tampering `initData`).

## Open product question (from `human/plan.md`)

- Confirm with stakeholder: **multiplayer in scope?** (PRD open question; affects later sprints.)

## Tech debt / follow-ups

- 

## Links

- `README.md` — run & deploy
- `PRD.md` — product

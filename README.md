# whac-a-mole

Telegram Mini App: real-time whac-a-mole. Product context is in `PRD.md`; work is organized in `sprints/`.

**Sprint 01 layout:** `server/` is the FastAPI + WebSocket entry (the old root `main.py` was removed in favor of `server/main.py`). **Run:** from the repo root, `uv run uvicorn server.main:app --reload --port 8000`. Set `BOT_TOKEN` in `server/.env` or a root `.env` (see `.env.example`). `GET /healthz` returns `{"ok":true}`. The WebSocket at `/ws` expects a first text message `{"type":"hello","init_data":"..."}` and validates Telegram `initData` with HMAC; invalid signatures get close code `4401`.

**Client:** `cd client && npm install && npm run dev` (Vite on port 5173). Copy `client/.env.example` to `client/.env.local` and set `VITE_WS_URL=ws://localhost:8000/ws` for a local handshake. The UI uses the Telegram Web App script when present; outside Telegram it uses a mock with empty `initData` (WebSocket auth will fail until you use a real Mini App session or valid signed data).

**Python:** `uv sync` (see `pyproject.toml`). **Tests:** `uv run python -m unittest server.test_auth -v`.

## Deploy

**Full walkthrough (Fly.io + Cloudflare Pages, BotFather, CORS, checklist, troubleshooting):** [docs/DEPLOY.md](docs/DEPLOY.md)

Short version: put the **API** on Fly (`fly deploy`, `BOT_TOKEN` + `ALLOWED_ORIGIN` as secrets), the **client** on Cloudflare Pages (build `client/`, output `client/dist`, env `VITE_WS_URL=wss://<your-fly-app>.fly.dev/ws`), and set the bot’s Mini App URL to the **Pages** URL, not the API.
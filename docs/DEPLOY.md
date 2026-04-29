# Deployment guide — Fly.io (API) + Cloudflare Pages (client)

This project splits **two public URLs**:

| Role | Host | What it serves |
|------|------|----------------|
| **Client** | Cloudflare Pages | Static Vite build (HTML/JS). This is the URL you give **BotFather** as the Mini App. |
| **API** | Fly.io | FastAPI: `GET /healthz`, WebSocket at path `/ws` (use `wss://` in the browser). You **do not** set the bot’s Web App URL to Fly. |

`VITE_WS_URL` is baked in at **build time** on Pages. The browser then opens a WebSocket to Fly (`wss://…/ws`).

**Order that avoids rework:** (1) push the repo to GitHub, (2) deploy the API on Fly, (3) create the Pages project and set `VITE_WS_URL`, (4) set `ALLOWED_ORIGIN` on Fly to match Pages, (5) point the bot to Pages.

---

## 0. Prerequisites

- A **Telegram bot** from [@BotFather](https://t.me/botfather): a bot token (looks like `123456789:AAH...`). Never commit it.
- **GitHub** with this repo on it (Cloudflare pulls from git).
- Accounts on [Fly.io](https://fly.io) and [Cloudflare](https://dash.cloudflare.com) (free tiers are enough for a hackathon).
- [flyctl](https://fly.io/docs/hands-on/install-flyctl/) installed: `fly version`.

---

## 1. API on Fly.io

All commands below are from the **repository root** (where `Dockerfile`, `fly.toml`, and `pyproject.toml` are).

### 1.1 Log in

```bash
fly auth login
```

Pick your org when prompted.

### 1.2 App name

`fly.toml` has `app = "whac-a-mole-hack"`. If Fly says the name is taken, either:

- Edit `fly.toml` and set `app = "your-unique-name"`, or  
- Run `fly apps create <your-unique-name>` and set the same name in `fly.toml`, or  
- Use `fly launch` once (see Fly docs) and let it create/update `fly.toml`. What matters: **`internal_port` is 8080** to match the Dockerfile/uvicorn default.

The public URL will be: `https://<app>.fly.dev`.

### 1.3 Set the bot token (before or after first deploy; secrets are applied on next deploy)

```bash
fly secrets set BOT_TOKEN="PASTE_YOUR_BOTFATHER_TOKEN_HERE" -a <your-app-name>
```

Omit `-a` if your shell is already in a linked app directory. List (names only, not values): `fly secrets list`.

`ALLOWED_ORIGIN` (CORS) should be the **Cloudflare Pages origin** only. You can set it in the next step after you know the Pages URL. Format:

- `https://yourproject.pages.dev`  
- **No** trailing slash, **no** path, **https** (unless you use a custom domain, then that origin).

```bash
fly secrets set ALLOWED_ORIGIN="https://YOUR-SUBDOMAIN.pages.dev" -a <your-app-name>
```

To change a secret: run `fly secrets set` again with the new value.

### 1.4 Deploy

```bash
fly deploy
```

Watch the build. First deploy can take a few minutes (remote builder).

### 1.5 Verify the API

In a browser:

- `https://<your-app>.fly.dev/` — small JSON with `service`, `health`, `websocket`.
- `https://<your-app>.fly.dev/healthz` — `{"ok": true}`.

WebSocket (rough check): the server expects a first **text** frame within 5s:  
`{"type":"hello","init_data":"..."}`. A valid `initData` is only available from a real Mini App; until then, wrong/empty `initData` can yield close code **4401** — that still proves the route and TLS work.

---

## 2. Client on Cloudflare Pages

You need a **project** that builds the `client` folder and publishes `client/dist`.

### 2.1 Connect the repo

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Authorize GitHub and select the repository and branch (usually `main`).

### 2.2 Build settings

Use a **static** (no framework auto-detect) setup so paths match this monorepo:

| Setting | Value |
|--------|--------|
| **Root directory (optional)** | `/` (repo root), **or** if CF requires a subfolder, set to repository root and keep paths below relative to that. |
| **Build command** | `cd client && npm ci && npm run build` |
| **Build output directory** | `client/dist` |

`npm ci` is preferred in CI; `npm install` works if you have no lockfile (this repo has `client/package-lock.json`).

**Framework:** “None” / Vite is fine as long as the build command and output are exactly as above.

### 2.3 Environment variable (required)

In the Pages project: **Settings** → **Environment variables** → add for **Production** (and **Preview** if you want PR previews to talk to a staging API — optional):

| Name | Example value |
|------|----------------|
| `VITE_WS_URL` | `wss://your-fly-app.fly.dev/ws` |

Rules:

- **`wss://`**, not `http://` or `ws://` to an HTTPS page (mixed content will block the socket).
- Host and path must match your Fly app; path is `/ws` for this project.

Vite inlines this at build time, so after **any** change to `VITE_WS_URL` you must **retrigger a production deploy** (e.g. push a commit or “Retry deployment” from the dashboard.

### 2.4 After first successful deploy

Your site will be something like `https://<name>.pages.dev` (or a team subdomain). Open it in a normal browser: you should see the Pixi canvas and the debug area. The WebSocket line may show errors until the bot token and `initData` are correct, but the page should load.

---

## 3. Point Telegram at the **client** (not Fly)

1. Open [@BotFather](https://t.me/botfather).
2. `/mybots` → your bot → **Bot Settings** (or **/myapps** flow for Mini Apps, depending on BotFather UI at the time).
3. Set the **Web App** / **Mini App** URL to your **Cloudflare Pages HTTPS URL** (e.g. `https://<project>.pages.dev`), with **no** extra path unless you configured one.

4. On your phone: open `https://t.me/<YourBotName>?startapp=...` or the menu entry that starts the Web App. The app loads from Pages; it will connect to Fly using `VITE_WS_URL`.

---

## 4. Lock CORS: Fly `ALLOWED_ORIGIN` = Pages

If the client origin does not **exactly** match `ALLOWED_ORIGIN` (when set), the browser can block CORS. For a Mini App, the “origin” of the page is the Pages origin.

- Use the same scheme + host you see in the address bar.  
- If you add a **custom domain** on Cloudflare, set `ALLOWED_ORIGIN` to that origin and rebuild the client on that domain for consistency (or set multiple origins in code in a later iteration — the current app uses a single `ALLOWED_ORIGIN` from env).

After setting secrets:

```bash
fly deploy
```

or rely on the next release; if CORS is wrong, you’ll see blocked requests in the device/browser devtools and the WebSocket may fail in odd ways. **Fix the origin first.**

---

## 5. Checklist before you call Sprint 01 “done”

- [ ] `https://<fly>.fly.dev/healthz` returns `ok`.
- [ ] `https://<pages>.pages.dev` loads the UI.
- [ ] In Telegram (real phone): Mini App opens; debug shows non-zero `initData len` and a successful `welcome` / `player_id` (once token matches).
- [ ] **T9 (tampered initData):** Desktop Telegram, open devtools, change `Telegram.WebApp.initData` to a bogus string, run `whacReconnect()` in the page console, confirm debug shows close **4401** (auth rejected).
- [ ] `sprints/sprint-01/human/report.md` and `sprints/sprint-01/ai/handoff.md` filled with your real URLs and notes.

---

## 6. Troubleshooting

| Symptom | Things to check |
|--------|-------------------|
| **Blank or broken static site** | Pages build logs: `npm` errors, wrong **output** path `client/dist`. |
| **`VITE_WS_URL` undefined in built JS** | Env not set in Pages, or you didn’t rebuild after adding it. |
| **WebSocket never connects (browser)** | Mixed content (page https, env `ws://` to wrong host), typo in URL, or Fly app down. Check `fly status`, `fly logs`. |
| **4401 on every real Mini App** | `BOT_TOKEN` on Fly is wrong or a different bot than the one you opened the Mini App from. Token must be for the same bot. |
| **CORS / fetch blocked** | `ALLOWED_ORIGIN` on Fly not equal to the Pages (or custom) **origin** you use. |
| **Fly 502 / crash on boot** | `fly logs`; often missing `BOT_TOKEN` (WS path still runs but hello fails) or app listening on wrong port. This image listens on `8080` inside the machine; `fly.toml` `internal_port` must be `8080`. |

---

## 7. Optional: custom domain (Pages + Fly)

- **Pages:** add a custom domain in the Pages project; set DNS as Cloudflare shows.  
- Rebuild the client; update BotFather to the new **https** URL if you switch.  
- Update `ALLOWED_ORIGIN` to that origin.  
- `VITE_WS_URL` is still the **Fly** `wss` URL unless you add a reverse proxy in front of the API (out of scope for the default guide).

---

## 8. Local env reminder (not production)

- **Server:** `server/.env` with `BOT_TOKEN=…` (never commit).  
- **Client:** `client/.env.local` with `VITE_WS_URL=ws://127.0.0.1:8000/ws` and run Vite + Uvicorn locally.  
- Production `VITE_WS_URL` is **not** in git; it lives in Cloudflare.

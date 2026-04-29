# Sprint 01 — Report

Fill this in when deploy + device tests are done (tasks T6–T10).

## URLs

| What | URL |
|------|-----|
| Client (Cloudflare Pages) | `https://____________.pages.dev` |
| API (Fly.io) | `https://____________.fly.dev` |
| Bot | `t.me/____________` |

## What shipped

- [ ] Mini App opens from bot deep-link on **iOS** Telegram
- [ ] Same on **Android** Telegram
- [ ] Debug strip shows non-zero `initData len` and `ws: …` with `welcome` / `player_id`
- [ ] Tampered `initData` → WebSocket closes **4401** and debug shows it (T9)

## Evidence

- Screen recording or link (30s): ____________________
- Screenshot (optional): ____________________

## Surprises / issues

- 

## Next-sprint risks

- 

## Notes

- Fly secrets used: `BOT_TOKEN`, `ALLOWED_ORIGIN` = Pages origin (https, no trailing slash unless you tested with one).

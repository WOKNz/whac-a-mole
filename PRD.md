# Whac-A-Mole TMA — Product Requirements Document

**Status:** Draft v1 — hackathon scope
**Owner:** Solo dev
**Timebox:** ~1 week, sprint-driven (see `/sprints/`)
**Date:** 2026-04-29

---

## 1. Overview & Vision

A real-time, **always-on, single-world** multiplayer Whac-A-Mole arcade game that lives entirely inside Telegram as a Mini App. There are no rooms, no lobbies, no host, and no start button. The world runs on a perpetual loop: a 30-second epoch of play, then a 5-second break (results + name picker), then the next epoch. Anyone who opens the bot is dropped in for the next epoch.

**Vision:** the snappiest, lowest-friction casual game on Telegram. Open the bot, you're in the next round. No setup, no waiting on friends, no buttons to press.

**Why this wins the hackathon:** judged on polish + novelty. Novelty comes from the *shared-world, no-room* design — most multiplayer games make you wait for a lobby; this one makes you wait at most 35 seconds (one epoch + break). Polish comes from a tight 30-second loop, juicy animations, and zero friction to play.

---

## 2. Target User & Platform

**Target user:** consumers on mobile Telegram who want a 30-second hit of fun. No account creation, no install, no payment, no friends required — there are always other players in the world.

**Platform:** Telegram Mini App (TMA), opened via:
- Bot menu button (primary).
- Bot deep-link: `t.me/<bot>` or `t.me/<bot>?startapp` (any payload ignored — there are no rooms).
- Shared link in any chat — same entrypoint.

**Telegram primitives we rely on:**
- **WebApp SDK** (`window.Telegram.WebApp`) — viewport, theme, `expand()`, `HapticFeedback`, `BackButton`.
- **`initData`** — signed payload from Telegram, validated server-side via HMAC over the bot token. This is our auth: no passwords, no OAuth. Used for stable identity (`telegram_user_id`) so a player's score and name persist across reconnects within a session.
- **Share flow** — bare bot link shared into a chat is enough; no room state to encode in the URL.

**Form factor:** mobile portrait, one-handed thumb play. Desktop Telegram supported but not optimized.

---

## 3. Goals & Success Metrics

Hackathon-relevant. Not SaaS KPIs.

| Goal | Metric | Target |
|---|---|---|
| Polish (judging) | Subjective: animations, feel, audio, transitions | "Looks shipped, not hacked" |
| Novelty (judging) | Shared-grid multiplayer is demonstrable live on stage | 2+ devices in a synced round during demo |
| Performance | Tap-to-visual-feedback latency | < 100 ms p95 local; < 150 ms p95 multiplayer |
| Frame rate | Sustained FPS on a mid-tier Android (e.g. Pixel 6) | 60 FPS during peak mole spawn |
| Time-to-fun | Cold open to first whack | < 5 seconds |
| Join friction | Taps from group-chat link to in-game | <= 2 |

**Non-goals as metrics:** DAU, retention, monetization. This is a demo.

---

## 4. Core Gameplay

### 4.1 Round
- **Duration:** 30 seconds. Hard reset at the end.
- **End state:** highest score wins. Eliminated players show their final score but cannot win.
- **Loop:** results screen -> "Play again" returns same lobby with same players.

### 4.2 Grid scaling
Grid size = `(3 + n) x (3 + n)`, capped at `6 x 6`, where `n` is the number of *active* players in the room at round start.

| Players (n) | Grid |
|---|---|
| 1 | 4 x 4 |
| 2 | 5 x 5 |
| 3+ | 6 x 6 (capped) |

Eliminations mid-round do **not** shrink the grid.

### 4.3 Mole types

| Type | Effect on whacker | Visual cue | Spawn weight (initial) |
|---|---|---|---|
| Standard | +10 points | Brown, smiling | 75% |
| Negative | -15 points | Red, angry, with a minus sign | 20% |
| Explosion | Player eliminated for the round | Black, lit fuse, distinct sound + vibration warning | 5% |

**Spawn pacing:** start at ~1 mole/sec, ramp to ~3 moles/sec by t=20s. Multiple moles can be live simultaneously; up time ~0.9–1.4s decreasing with round progress. Explosion mole has a longer "tell" (visible 0.5s before tappable) so it's reactable, not pure RNG.

### 4.4 Scoring & elimination
- Score is per-player, accumulated across the round.
- Negative score is allowed (you can finish below zero).
- Explosion = eliminated immediately. Eliminated players see a spectator overlay with live scores; cannot tap.
- Tie-break: first player to reach the tied score wins.

### 4.5 Multiplayer mechanic
**Shared grid.** All players in the room see the *same* moles in the *same* cells at the *same* time. First tap on a given mole wins it; subsequent taps on that cell within the same spawn are no-ops (with a "miss" haptic).

This is the novelty hook: it's competitive in a way single-player Whac-A-Mole isn't.

---

## 5. Multiplayer Model

### 5.1 Recommendation: authoritative server, WebSocket transport

A small Python backend (FastAPI + `websockets`, hosted free tier) owns:
- Room state (players, scores, eliminated set).
- Mole spawn schedule (deterministic seed per round, broadcast at round start).
- First-tap arbitration (server is source of truth on who whacked what).

**Why authoritative server, not P2P:**
- **Cheating:** client-authoritative scoring in a Telegram web context is trivially exploitable via devtools. Server arbitration is a 1-day cost and removes the entire class of "doctored score" issues.
- **Sync:** with a deterministic seed broadcast at `round_start`, clients render moles locally on a shared clock; the server only arbitrates *taps*. Bandwidth is tiny.
- **Latency:** Cloudflare/Fly free tiers in EU give ~30–60ms RTT to most Telegram users. Combined with optimistic client-side hit feedback (show the squish immediately, reconcile with server within 1 frame), perceived latency stays under the 100ms budget.

### 5.2 Room lifecycle
1. Host opens bot, taps "New room" -> bot returns deep-link `t.me/<bot>?startapp=<room_id>`.
2. Host shares link to group chat via `WebApp.switchInlineQuery`.
3. Joiners tap link -> Mini App opens with `startapp=<room_id>` -> WebSocket connects, joins lobby.
4. Host taps "Start" (Telegram MainButton). Server locks roster, computes grid size, broadcasts seed + `round_start_at` (server timestamp + 1s buffer).
5. Round runs. Server arbitrates taps. At `round_end_at`, server broadcasts final scores.
6. Results screen. "Play again" re-uses the room and roster.

### 5.3 Wire protocol (sketch)
- `join {room_id, init_data}` -> `joined {player_id, roster}`
- `start {}` (host only) -> `round_start {seed, start_at, grid_size, players}`
- `tap {cell, mole_id, client_ts}` -> `tap_result {mole_id, winner_id, delta_score, eliminated?}`
- `round_end {scores, winner_id}`

### 5.4 Latency budget (tap -> visual feedback)

| Segment | Budget |
|---|---|
| Touch event to JS handler | < 16 ms (1 frame) |
| Optimistic local squish render | < 16 ms |
| WebSocket RTT to server | < 80 ms p95 |
| Reconciliation render | < 16 ms |
| **Total to authoritative feedback** | **< 130 ms p95** |
| **Total to optimistic feedback** | **< 32 ms** |

---

## 6. Functional Requirements

### 6.1 Screens
1. **Splash** — logo, "Tap to start", auto-applies Telegram theme. Loads assets. < 2s.
2. **Lobby** — room code, copy/share button, roster with avatars (from Telegram), Start (host only, via `MainButton`), countdown when starting.
3. **Game** — grid, timer (top), live scores (side or top strip), haptic on every interaction, mole animations.
4. **Results** — winner banner, final scores ranked, "Play again" + "Share result" buttons.

### 6.2 Input
- Tap / touch only. No drag, no multi-touch chords.
- Telegram `HapticFeedback.impactOccurred('light')` on hit, `('heavy')` on explosion, `notificationOccurred('error')` on negative mole.
- `BackButton` -> "Leave room?" confirm.

### 6.3 Animations
- Mole rise/fall: ~150ms ease-out / ease-in.
- Whack: squish + particle burst, < 200ms.
- Score popup: floating "+10" / "-15" with fade.
- Explosion: screen shake (subtle), red vignette, eliminated player's UI greys out.

### 6.4 Audio (optional, ship if time)
- One whack SFX, one negative SFX, one explosion SFX, one round-end stinger. Muted by default; toggle persisted in `localStorage`.

---

## 7. Non-Functional Requirements

- **Lagless definition:** 60 FPS sustained on Pixel 6 / iPhone 12-class devices. Optimistic tap feedback < 32ms. Server-confirmed feedback < 150ms p95.
- **Memory:** < 100 MB JS heap. No memory growth across rounds (test 10 consecutive rounds).
- **Bundle size:** < 500 KB gzipped initial load. Assets lazy-loaded after splash.
- **Mobile-first:** designed for portrait 390x844 (iPhone) and 360x800 (common Android). Safe-area aware. Telegram theme variables respected.
- **Offline:** if WebSocket drops mid-round, show a non-blocking "Reconnecting..." banner; reconcile or forfeit on timeout. Solo mode works fully offline.
- **Auth:** every WebSocket connection validates `initData` HMAC server-side on connect. Reject unsigned.

---

## 8. Tech Stack Recommendation

**The Python skeleton is misleading for the client. Repurpose it as the backend.**

### Client
- **TypeScript + Vite** for build/dev ergonomics.
- **PixiJS** for rendering (Canvas/WebGL). Justification: lightweight, mature, faster than DOM for particle/squish animations, much simpler than Phaser for a fixed grid. ~100 KB gzip.
- **Plain DOM** for HUD/lobby/results (cheaper than rendering UI in canvas for a hackathon).
- **Telegram WebApp SDK** (script tag, no npm).
- **Hosting:** Cloudflare Pages (free, fast global edge, custom domain free).

### Backend
- **Python 3.13 + FastAPI + `websockets`** — leverage the existing `pyproject.toml`. Single process, in-memory room state (rooms are ephemeral, no DB needed).
- **Hosting:** Fly.io free tier (one shared-cpu-1x VM, EU region). Or Render free tier. Cloudflare Workers is tempting but WebSocket Durable Objects are a more complex path for a 1-week solo build — avoid.
- **No database.** Rooms live in memory; if the server restarts, rounds end. Acceptable for hackathon.

### Why not alternatives
- **Phaser:** heavier, more game-engine ceremony than this 16–36 cell grid needs.
- **Node backend:** would work, but the repo is already Python and the gain is marginal.
- **Supabase Realtime / Firebase:** introduces auth surface area that conflicts with Telegram `initData`. Not worth it.
- **Pure P2P (WebRTC):** NAT traversal + STUN/TURN setup eats two days; cheating is unfixable.

---

## 9. Roadmap

Execution is organized into **sprints**, not a fixed day-by-day plan. Each sprint lives in its own folder under `/sprints/sprint-NN/` and is structured into three sections:

- **`ai/`** — detailed specs, design notes, task breakdowns, and context the AI agent reads to do the work. Verbose is fine here.
- **`human/`** — compact summaries and progress reports for the human reviewer. Terse, glanceable.
- **`workspace/`** — everything else for that sprint: prototypes, scratch files, assets, drafts, throwaway code.

Stable artifacts that persist across sprints (this PRD, `pyproject.toml`, `main.py`, top-level `README.md`, the eventual `client/` and `server/` source trees) live at the repo root and are **not** duplicated into sprint folders.

See `/sprints/README.md` for the sprint workflow and templates.

**Slip discipline:** if a sprint runs long, cut audio and the explosion-mole tell animation before cutting polish — polish is half the grade.

---

## 10. Out of Scope

Explicitly not in v1:
- Persistent user profiles, accounts, or stats beyond a single round.
- Ranked ladders, ELO, leaderboards across rooms.
- Payments, Telegram Stars, in-app purchases.
- Ads.
- Custom mole skins, hammer skins, themes beyond Telegram's light/dark.
- Friend systems, chat, emotes.
- Tournament brackets, scheduled rounds.
- Localization (English only).
- Anti-cheat beyond server-authoritative scoring.
- Spectator mode for non-room members.
- Replays, highlight clips.
- Push notifications via the bot.

---

## 11. Open Questions & Risks

### Lead question — multiplayer scope contradiction
The interview said "out of scope: multi user" but then specified detailed multiplayer mechanics (shared grid, scoring across players, elimination). **This PRD treats multiplayer as in-scope** because it's the novelty hook judges will reward. **Confirm with stakeholder before the first build sprint.** If multiplayer is genuinely out, this PRD collapses to a 2-day single-player build and we should rethink the novelty angle entirely.

### Other open questions
1. **Join flow:** bot deep-link (`startapp=<room_id>`) vs. inline mode (room code typed in chat). Recommendation: deep-link only for v1; inline mode is extra work for marginal UX gain.
2. **Solo / single-player fallback:** if a host opens the app alone and taps Start, do we run a 1-player round or force a "waiting for players" gate? Recommendation: allow solo (1 player = 4x4) — it's a free retention surface and a safe demo fallback if multiplayer breaks live on stage.
3. **Empty-room timeout:** how long does a room linger if everyone leaves? Recommendation: 5 minutes, then GC.
4. **Round-start gating:** does the host start manually, or auto-start when room hits N players? Recommendation: manual via `MainButton` — gives the host control and avoids surprise starts.
5. **Reconnect semantics:** if a player drops and rejoins mid-round, do they resume with their score or sit out until next round? Recommendation: sit out — simpler, and 30s rounds make this nearly invisible.

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Demo-day Wi-Fi craters WS latency | M | H | Pre-record a 60s gameplay video as fallback. Run demo on cellular hotspot. |
| `initData` validation has a subtle bug -> auth fails in prod | M | H | Test on real Telegram, both iOS and Android, in an early sprint. Don't rely on a desktop client only. |
| PixiJS asset bundle blows past 500KB and load feels slow | L | M | Audit before the polish sprint. Use sprite atlases. |
| Cheating via client-side score tampering | L (with auth server) / H (without) | M | Already mitigated by server-authoritative model. |
| Solo dev burnout mid-build | M | H | Reserve a final buffer sprint for stabilization, not new features. |
| Telegram Mini App review/approval delays | L | M | Mini Apps don't require review for launch via deep-link; bot just needs to exist. Verify in sprint 01. |
| Two-device sync flake (clock skew, packet loss) on demo | M | H | Test with throttled network during the polish sprint. Hard-code optimistic-render fallback. |

---

## 12. Appendix — Decisions locked in this PRD

- Multiplayer is **in scope** (pending stakeholder confirmation — see open question 1).
- Stack: **TypeScript + Vite + PixiJS** client, **FastAPI + websockets** backend, **Cloudflare Pages + Fly.io** hosting.
- Architecture: **server-authoritative**, deterministic mole seed, optimistic client hit feedback.
- Latency budget: **< 32ms optimistic, < 150ms p95 confirmed.**
- Solo play allowed (1 player, 4x4 grid) as both a feature and a demo safety net.
- The existing Python skeleton becomes the backend; the client is a new TS/Vite project in `/client` (or a sibling repo — solo dev's choice).

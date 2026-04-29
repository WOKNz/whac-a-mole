import asyncio
import json
import os
from contextlib import asynccontextmanager
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from server.auth import validate_init_data

# Load .env from repo root or server/ when run via uvicorn from project root
load_dotenv()
load_dotenv("server/.env")

connections: dict[int, WebSocket] = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    connections.clear()


def _cors_origins() -> list[str]:
    o = os.environ.get("ALLOWED_ORIGIN", "").strip()
    if o:
        return [o]
    return ["*"]


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BOT_TOKEN = os.environ.get("BOT_TOKEN", "")


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "whac-a-mole-api",
        "health": "/healthz",
        "websocket": "/ws",
    }


@app.get("/healthz")
def healthz() -> dict[str, bool]:
    return {"ok": True}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket) -> None:
    await ws.accept()
    bot = BOT_TOKEN
    try:
        first = await asyncio.wait_for(ws.receive_text(), timeout=5.0)
    except (asyncio.TimeoutError, WebSocketDisconnect):
        await ws.close(code=4400)
        return
    if not bot:
        await ws.close(code=4500, reason="BOT_TOKEN not set")
        return
    try:
        msg: dict[str, Any] = json.loads(first)
    except json.JSONDecodeError:
        await ws.close(code=4400)
        return
    if msg.get("type") != "hello":
        await ws.close(code=4400)
        return
    raw = msg.get("init_data")
    if not isinstance(raw, str):
        await ws.close(code=4400)
        return
    data = validate_init_data(raw, bot)
    if data is None:
        await ws.close(code=4401)
        return
    user = data.get("user")
    if not isinstance(user, dict) or "id" not in user:
        await ws.close(code=4401)
        return
    player_id = int(user["id"])
    if player_id in connections:
        try:
            old = connections[player_id]
            await old.close(code=4000, reason="replaced")
        except Exception:
            pass
    connections[player_id] = ws
    try:
        await ws.send_text(
            json.dumps({"type": "welcome", "player_id": player_id})
        )
    except (WebSocketDisconnect, RuntimeError):
        connections.pop(player_id, None)
        return
    while True:
        try:
            data = await ws.receive_text()
        except WebSocketDisconnect:
            break
        # Echo (debug)
        try:
            await ws.send_text(data)
        except (WebSocketDisconnect, RuntimeError):
            break
    connections.pop(player_id, None)

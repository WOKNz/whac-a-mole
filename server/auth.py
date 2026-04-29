import hashlib
import hmac
import json
from typing import Any
from urllib.parse import parse_qsl


def validate_init_data(raw: str, bot_token: str) -> dict[str, Any] | None:
    """
    Verify Telegram Web App initData per:
    https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
    """
    if not raw or not bot_token:
        return None

    pairs = parse_qsl(raw, keep_blank_values=True)
    data: dict[str, str] = dict(pairs)
    received_hash = data.pop("hash", None)
    if not received_hash:
        return None

    check_pairs = sorted(data.items(), key=lambda kv: kv[0])
    data_check_string = "\n".join(f"{k}={v}" for k, v in check_pairs)

    # secret_key = HMAC_SHA256(key="WebAppData", msg=bot_token)
    secret_key = hmac.new(
        b"WebAppData", bot_token.encode("utf-8"), hashlib.sha256
    ).digest()
    computed = hmac.new(
        secret_key, data_check_string.encode("utf-8"), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(computed, received_hash):
        return None

    out: dict[str, Any] = {k: v for k, v in data.items()}
    if "user" in out and isinstance(out["user"], str):
        out["user"] = json.loads(out["user"])
    if "chat" in out and isinstance(out.get("chat"), str):
        out["chat"] = json.loads(out["chat"])
    if "receiver" in out and isinstance(out.get("receiver"), str):
        out["receiver"] = json.loads(out["receiver"])
    if "auth_date" in out and isinstance(out["auth_date"], str):
        try:
            out["auth_date"] = int(out["auth_date"])
        except ValueError:
            pass

    return out

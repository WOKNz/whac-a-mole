import hashlib
import hmac
import json
import unittest
from urllib.parse import urlencode

from server.auth import validate_init_data


def _synthetic_init_data(*, bot_token: str, user_id: int) -> str:
    user = json.dumps(
        {"id": user_id, "first_name": "Dev"}, separators=(",", ":")
    )
    fields: list[tuple[str, str]] = [
        ("auth_date", "2000000000"),
        ("user", user),
    ]
    data_check = "\n".join(f"{k}={v}" for k, v in sorted(fields, key=lambda t: t[0]))
    secret_key = hmac.new(
        b"WebAppData", bot_token.encode("utf-8"), hashlib.sha256
    ).digest()
    h = hmac.new(secret_key, data_check.encode("utf-8"), hashlib.sha256).hexdigest()
    return urlencode([*fields, ("hash", h)])


class TestInitDataValidation(unittest.TestCase):
    def test_valid_signature(self) -> None:
        token = "000000:AAA"
        raw = _synthetic_init_data(bot_token=token, user_id=7)
        out = validate_init_data(raw, token)
        self.assertIsNotNone(out)
        assert out is not None
        u = out["user"]
        self.assertEqual(u["id"], 7)

    def test_tampered_hash_rejected(self) -> None:
        token = "000000:AAA"
        raw = _synthetic_init_data(bot_token=token, user_id=1)
        bad = raw[:-5] + "0" * 5
        self.assertIsNone(validate_init_data(bad, token))

    def test_empty_fails(self) -> None:
        self.assertIsNone(validate_init_data("", "t"))


if __name__ == "__main__":
    unittest.main()

# Python (Flask example)
import hashlib, hmac, json, os, re
from flask import Flask, request

# If the notification secret is not set correctly, stop here at startup
NOTIFY_SECRET_HEX = os.environ.get("CN_NOTIFY_SECRET", "")
if not re.fullmatch(r"[0-9a-f]{64}", NOTIFY_SECRET_HEX):
    raise RuntimeError("CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)")
NOTIFY_KEY = bytes.fromhex(NOTIFY_SECRET_HEX)   # 32 bytes

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024   # body up to 100 KB (the same as the Express default); a larger body gets 413

@app.post("/cn-notify")
def cn_notify():
    raw = request.get_data()
    want = b"sha256=" + hmac.new(NOTIFY_KEY, raw, hashlib.sha256).hexdigest().encode("ascii")
    got = request.headers.get("ChainNative-Sig", "").encode("utf-8")
    if not hmac.compare_digest(got, want):
        return "", 401
    try:
        ev = json.loads(raw)
    except ValueError:
        return "", 400
    if not isinstance(ev, dict) or not isinstance(ev.get("eventId"), str) or ev["eventId"] == "":
        return "", 400   # the signature matches but the body cannot be read
    # Check that ev["storeId"] is your store and whether ev["eventId"] was received before, then process
    return "", 200

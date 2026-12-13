import base64, hashlib, hmac, os, re, secrets, time
from urllib.parse import urlencode

SECRET_HEX  = os.environ.get("CN_LINK_SECRET", "")  # secret (64 hex characters)
STORE_ID    = os.environ["CN_STORE_ID"]      # Store Id in Settings › General
KEY_ID      = os.environ["CN_KEY_ID"]        # Key ID
CHECKOUT_ID = os.environ["CN_CHECKOUT_ID"]   # Checkout ID
PAY_BASE    = os.environ["CN_PAY_BASE"]      # for example https://checkout.chainnative.io (production)

# If the secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), stop here
if not re.fullmatch(r"[0-9a-f]{64}", SECRET_HEX):
    raise RuntimeError("CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)")
KEY = bytes.fromhex(SECRET_HEX)              # 32 bytes
# If one of the 4 values (Store Id, Key ID, Checkout ID, address of the payment page) is empty, stop here too (not set stops above)
for name, value in [("CN_STORE_ID", STORE_ID), ("CN_KEY_ID", KEY_ID), ("CN_CHECKOUT_ID", CHECKOUT_ID), ("CN_PAY_BASE", PAY_BASE)]:
    if not value:
        raise RuntimeError(name + " is not set")

def make_link(ord, amt, cur, exp=None, n=None):
    exp = exp or str(int(time.time()) + 15 * 60)                                    # 15 minutes from now (60 minutes at most)
    n = n or base64.urlsafe_b64encode(secrets.token_bytes(16)).decode().rstrip("=")  # 22 characters
    base = "\n".join(["CN-RECEIVE-v1", STORE_ID, KEY_ID, CHECKOUT_ID, ord, amt, cur, exp, n])
    sig = hmac.new(KEY, base.encode("utf-8"), hashlib.sha256).hexdigest()
    q = urlencode({"v": "1", "kid": KEY_ID, "ord": ord, "amt": amt, "cur": cur, "exp": exp, "n": n, "sig": sig})
    return f"{PAY_BASE}/pay/{CHECKOUT_ID}?{q}"

# Example: make_link("A-1001", "1500", "JPY")

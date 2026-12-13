# Check make_link.py with the test vector of the integration kit (section 2-1).
# Prints OK and exits 0 when sig is the expected value; prints NG and exits 1 otherwise.
# All values here are made up. Never put a real secret in this file.
import os
import sys
from urllib.parse import parse_qs, urlsplit

os.environ["CN_LINK_SECRET"] = "a" * 64
os.environ["CN_STORE_ID"] = "ExampleStore1234"
os.environ["CN_KEY_ID"] = "kid12345"
os.environ["CN_CHECKOUT_ID"] = "clx0abcdefghijklmnopqrst"
os.environ["CN_PAY_BASE"] = "https://checkout.chainnative.io"

EXPECTED = "b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f"

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_link import make_link  # noqa: E402  (the environment must be set before the import)

link = make_link("ORDER-1", "12.5", "USD", "1795000000", "AAAAAAAAAAAAAAAAAAAAAA")
sig = parse_qs(urlsplit(link).query).get("sig", [""])[0]
if sig == EXPECTED:
    print("OK")
    sys.exit(0)
print(f"NG sig={sig} (expected {EXPECTED})")
sys.exit(1)

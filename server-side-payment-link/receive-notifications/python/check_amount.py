# Check compare_amount.py: amounts in the right form are compared as before, and any other form stops with an error.
# Prints one line per value (OK / NG), and exits 0 when all are OK, 1 otherwise. All values here are made up.
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from compare_amount import cmp_amount, is_overpaid  # noqa: E402

failed = 0


def check(name, ok):
    global failed
    if not ok:
        failed += 1
    print(("OK" if ok else "NG") + "  " + name)


def stops(f):
    try:
        f()
        return False
    except Exception:
        return True


# Right form: compared as before
check('cmp_amount("12.5", "12.5") = 0', cmp_amount("12.5", "12.5") == 0)
check('cmp_amount("1500", "12.5") = 1', cmp_amount("1500", "12.5") == 1)
check('cmp_amount("0.00000001", "12.5") = -1', cmp_amount("0.00000001", "12.5") == -1)
check('cmp_amount("12.50000000", "12.5") = 0 (8 decimal places)', cmp_amount("12.50000000", "12.5") == 0)
check('is_overpaid("12.626", "12.5") = True (more than 1% over)', is_overpaid("12.626", "12.5") is True)
check('is_overpaid("12.625", "12.5") = False (exactly 1% over)', is_overpaid("12.625", "12.5") is False)

# Any other form: stops with an error, as either argument, in both functions
BAD = ["12.500000001", "1.250000000", "12.5.1", "0x10", "", "abc", "1e9", "Infinity", "１２.５", " 12.5", "12.5 ", "12.5\n",
       "-1", "+1", ".5", "5.", "1,500", "NaN", 12.5, None]
for v in BAD:
    shown = json.dumps(v, ensure_ascii=False) if isinstance(v, str) else repr(v)
    check("stops: " + shown,
          stops(lambda: cmp_amount(v, "12.5")) and stops(lambda: cmp_amount("12.5", v))
          and stops(lambda: is_overpaid(v, "12.5")) and stops(lambda: is_overpaid("12.5", v)))

print("OK" if failed == 0 else "NG (%d)" % failed)
sys.exit(0 if failed == 0 else 1)

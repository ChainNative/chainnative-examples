import re
from decimal import Decimal

# Any other form than digits with up to 8 decimal places (for example 12.5 or 1500) stops here with an error (it is never compared)
def cn_amount(s):
    if not isinstance(s, str) or not re.fullmatch(r"[0-9]+(\.[0-9]{1,8})?", s):
        raise ValueError("amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)")
    return Decimal(s)

# Compare decimal-string amounts without floating point (1 if a is larger, 0 if equal, -1 if smaller)
def cmp_amount(a, b):
    x, y = cn_amount(a), cn_amount(b)
    return (x > y) - (x < y)

# Overpaid? (the amount paid is more than 1% over the invoice amount)
def is_overpaid(paid_amount, amount):
    return cn_amount(paid_amount) * 100 > cn_amount(amount) * 101
# Example: cmp_amount(ev["paidAmount"], ev["amount"]) >= 0 means enough was paid. is_overpaid(...) means set the "overpaid" flag

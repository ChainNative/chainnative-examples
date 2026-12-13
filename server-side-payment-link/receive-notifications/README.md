# Receive payment notifications (Server-side payment link)

[日本語](README.ja.md)

> **Do not go live until your server passes the test sender** (`test-sender/cn-test-sender.js`: all lines `OK`, and your order records match the expected state).

**If you let an AI do the work, give it the Server-side payment link integration kit ([`../../kits/`](../../kits/)). If you write the code by hand, copy these samples.**

| File | What it is |
|---|---|
| `node/receive.js`, `php/receive.php`, `python/receive.py` | Receive a notification and verify the signature (Node.js with Express, PHP, Python with Flask) |
| `node/compare-amount.js`, `php/compare_amount.php`, `python/compare_amount.py` | Compare amounts without floating point: enough paid? overpaid (more than 1% over)? Any other form than digits with up to 8 decimal places stops with an error (it is never compared) |
| `node/check-amount.js`, `php/check_amount.php`, `python/check_amount.py` | Run the comparison with made-up amounts and print `OK` (right forms are compared; other forms such as 9 decimal places, `1e9` or spaces stop) |
| `test-sender/cn-test-sender.js` | The test sender (Node.js 18 or later). Sends signed test notifications to **your** server. Sends nothing to ChainNative |

The receive samples stop at verifying the signature. **What comes after the signature is not code here**: add it to fit how you keep orders, in the order below.
For a form that runs, see the sample shop ([`../sample-shop/`](../sample-shop/)).

## Settings (environment variables)

| Name | Content | Secret? |
|---|---|---|
| `CN_NOTIFY_SECRET` | Notification secret (64 hex characters). Shown only once, when you press **Create notification secret** on the **Server-side payment links** page. **It is different from the link secret** | **Secret** |
| `CN_STORE_ID` | Store Id (**Settings** › General) | Not secret |

Put the secret into your server settings yourself. Do not paste it into email, chat or a conversation with an AI, and do not put it in pages, logs or the repository.
If the notification secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), the samples stop without computing. Never return 200 in that case.

## Mark orders as paid: the order of work

In the part that receives notifications, process in this order (§ numbers refer to the Server-side payment link integration kit in [`../../kits/`](../../kits/)).

1. Verify the signature (§2-2). If it does not match, return 401 and stop. If the signature matches but the body cannot be read (not JSON, `eventId` missing or empty), return 400 and stop
2. Check that `storeId` is your store (`CN_STORE_ID`). If not, return 2xx and stop
3. Check whether you received this `eventId` before. If you did, return 2xx and stop (**process the same notification only once**). If not, record the `eventId`
   - **Write the `eventId` record and the order update (steps 4 to 6) as one unit (a transaction)**. If the processing fails and you return 5xx, do not keep the `eventId` record either (if you keep it, the resend is dropped as "received before", and an order that was paid never becomes paid)
   - Make `eventId` a key that does not allow duplicates (so that when the same notification arrives twice at the same time, only one is processed)
   - Keep the `eventId` records for longer than 60 days (a notification can be resent by hand for 60 days)
4. Find your order by `merchantOrderId`. If it is not found, record the notification, return 2xx and stop (a person looks at it)
5. Keep the invoice state **per `invoiceId`**. A notification may overwrite the state only when the state becomes stronger, or when it is equally strong and its `occurredAt` is newer. Strength: **created < processing < expired, partial, paidLate, invalid (these 4 are equally strong) < settled**. **Once an order is marked as paid, never return it to unpaid, whatever arrives later** (notifications do not always arrive in order)
6. Only when `type` is `receive.invoice.settled`, check the next 3 points. **Only when all 3 pass**, mark the order as paid
   - `amount` is the same as your order amount. Check this by its being **the same text as the string you put in the link's `amt`** (if the order amount is stored in a form like `12.50`, convert it to the same form as `amt` before comparing, or check that they are equal (0) with the comparison in §4-3)
   - `currency` is **the same text** as your order currency
   - `paidAmount` is **at least** `amount` (compare with "How to compare amounts" below)
   If they do not pass, do not mark as paid; set a flag for manual review (also set the permanent flag from §2-1). Only when `paidAmount` is **more than 1%** larger than `amount`, mark as paid and also set an "overpaid" flag (a person decides what to do with the difference). A smaller difference is treated as a normal payment, with no flag
7. Return 2xx

**How to compare amounts**

- The amount to pay is set by rounding up to the smallest unit of the currency used to pay (0.00000001 BTC for bitcoin, 0.000001 USDT for USDT). So even when exactly the right amount is paid, `paidAmount` can come out slightly larger than `amount` for some currencies. Do not make "`paidAmount` equals `amount`" a condition for paid. Do not set an "overpaid" flag for this small difference
- `amount` and `paidAmount` are strings of digits and a decimal point only (up to 8 decimal places). **Do not compare with floating point (`parseFloat`, `float`)**. Pad the decimal part with 0s at the end to 8 digits, join it to the integer part, and compare those integers. "More than 1% larger" means `paidAmount` × 100 > `amount` × 101, compared using those integers (sample code = §4-3)

- If you have a system that cancels unpaid orders automatically after a time, do not cancel before a notification that ends the invoice (`receive.invoice.expired`, `invalid`) arrives. If settled arrives for an order that was already canceled, set a flag for manual review
- **Do not treat the customer's return to the Redirect URL page as proof of payment**. On the return page, show the current state of the order, and mark as paid only by step 6 above. Do not deliver goods there either
- If another settled notification arrives for an order already marked as paid (even with a different `eventId`), do not ship or grant twice. If that settled is for a **different `invoiceId`**, the customer may have paid twice, so set a flag for manual review (a person decides on refunds, etc.)

## Run the test sender

1. Create **3 test orders** with the same amount and currency, unpaid: order A (paid), order B (overpaid), order C (not paid). Do not use real order numbers
2. Run your server with `CN_NOTIFY_SECRET` and `CN_STORE_ID` set. **For this local test, do not use the real notification secret**: make a 64-character hex value just for testing (for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`) and use it as `CN_NOTIFY_SECRET`. Put the real secret only in the settings of the production server, and never in the environment where an AI works
3. Run the test sender with the same two values:

```sh
node test-sender/cn-test-sender.js http://localhost:3000/cn-notify TEST-A TEST-B TEST-C 12.5 USD
```

The `OK` lines only look at the answer codes. Afterwards, read your own order records: A is paid (shipped once, no "overpaid" flag, a flag for manual review after line 9), B is paid with an "overpaid" flag, C is not paid (also after line 1-9, a processing alone).
The test sender cannot show that real notifications arrive from ChainNative: before going live, also open one real link and press **Pay Now**, and pay the store's minimum amount once (see the integration kit).

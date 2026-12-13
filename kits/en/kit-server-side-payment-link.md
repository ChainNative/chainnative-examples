# ChainNative integration kit: Server-side payment link

> Version 2 (2026-12). English version of the Japanese original.

## How to use this file

**To the store's developer**: Give this file, as it is, to your AI (Claude Code or similar). The AI adds two parts to your server: "the part that creates payment links" and "the part that receives payment notifications". Before you give it, finish the preparation in §1.

Here, payment notifications are how the result of a Server-side payment link payment is reported to your own server. You set them up on the **Server-side payment links** page: in the left menu, **Payments** › **Hosted Checkout** › in the list, on the row whose **Type** is **Server-side link**, **How to create a payment link** › **Server-side payment links** (§1-1).

**To the AI that received this file**: Follow these 7 rules while you work.

1. **Work from this file only**. Do not call the ChainNative API (there is no API key). You only create links inside your own server. You do not need to look for other documents
2. **Do not ask for secret values to be pasted into the conversation**. The developer puts the secrets into the server settings (environment variables, etc.) themselves. Do not show secrets in code, logs, screens or replies
3. **Do not guess values you do not know**. Ask the developer about the items in §1-3 before you write
4. **Do not create fields or behavior that are not in this file**. A link has only the 8 fields in §2-1. A notification has only the 11 fields in §2-2
5. **Build on the sample code in §4**. Do not remove the secret check (the part that stops when the secret is not set correctly) or the way signatures are compared
6. **If the site is built in a way the samples do not cover, you may rewrite it based on the samples**. But do not change the rules in §3. After rewriting, you must run §6
7. **After writing, test in the order of §5, then do §6 "Final check"**. Do not pass anything just by reading the code. Run it and show evidence

## 1. Prerequisites (what you need before you start)

### 1-1. What the store owner (Owner) finishes beforehand on the ChainNative screens

1. **A wallet is connected to the store**
2. **Create one Hosted Checkout of the type Server-side payment link**: In the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout** › under **Amount Type**, choose **Server-side payment link (your server sets the amount)** › enter **Name shown to customers** (the store or service name shown to customers) and **Redirect URL** (the page on your site that customers return to after paying), then **Create**
3. **Create the link secret**: In the list, on the row you created, **How to create a payment link** › in the window, **Server-side payment links** › **Create secret**. The secret (64 hex characters) is **shown on the screen only this once**. Also note the **Key ID** on the same page
4. **Enter the notification address**: On the same **Server-side payment links** page, in the lower section, enter in **Address** the URL of your server that receives notifications, then **Save**. A store has one address
   - Allowed addresses: starts with `https://`, port 443, a host name reachable from outside (internal or private addresses are not allowed). URLs that contain a user name or password, and `.onion`, are not allowed
5. **Create the notification secret**: **Create notification secret** in the same section. The secret (64 hex characters) is **shown on the screen only this once**. **It is different from the link secret**
6. Notifications are sent **only while both the address and the notification secret are set**. Events that happened before both were set are not sent later

### 1-2. Values to put into your server settings (environment variables)

The names are examples. You may change them to fit your system. **The developer enters the 2 secrets themselves** (do not paste them into email, chat, or a conversation with an AI).

| Environment variable | Content | Where to find it | Secret? |
|---|---|---|---|
| `CN_LINK_SECRET` | Link secret (64 hex characters) | Only once, when you press **Create secret** on the **Server-side payment links** page | **Secret** |
| `CN_NOTIFY_SECRET` | Notification secret (64 hex characters) | Only once, when you press **Create notification secret** on the same page | **Secret** |
| `CN_KEY_ID` | Key ID (8 to 32 letters and digits) | The **Server-side payment links** page. Use the value exactly as copied from the page | Not secret |
| `CN_CHECKOUT_ID` | Checkout ID (20 to 32 lowercase letters and digits) | `Checkout ID:` in the **How to create a payment link** window (you can copy it with **Copy**) | Not secret |
| `CN_STORE_ID` | Store Id | **Store Id** under **Settings** in the left menu (the General page) | Not secret |
| `CN_PAY_BASE` | Address of the payment page | In the **How to create a payment link** window, the part of the `Payment link starts with:` value before `/pay/`. **Do not add `/` at the end**. In production it is `https://checkout.chainnative.io` | Not secret |

- If your system cannot use environment variables, you may put the values in the site's settings file. But put it where it cannot be read from the web and where it does not go into the repository, and make it readable from both the part that creates links and the part that receives notifications (including admin tools and scheduled jobs)
- There is one secret per store, shared by all of the store's Server-side payment link Hosted Checkouts (the Key ID is shared too)
- If you lose a secret, create a new one with **Replace secret** on the same page (the Key ID also changes). Links signed with the old secret can still be used for 61 minutes after the replacement. **Replacing the notification secret has no such grace period** (from the moment of replacement, notifications are signed only with the new secret)

### 1-3. What the AI asks the developer before writing

1. The server language and framework (the samples in §4 are Node.js, PHP and Python)
2. Where orders are kept (a table, a file, etc.) and the names of the **order number, amount and currency** fields. Where to put the **"paid" mark**
3. Where notifications are received. Ask about these 2 separately
   - The path inside your server that waits for notifications (for example `/cn-notify`)
   - The `https://` URL reachable from outside that you entered in **Address** (§1-1 item 4; it reaches the path above). While you test (1) of §5 locally, you may point the test sender at `http://localhost:…` (this is separate from the URL entered in Address)
4. Whether there is a **Redirect URL** page (the page customers return to after paying)
5. The store currency (**Default currency**). The link currency (`cur`) is refused if it is not the same as this

## 2. Order of work

There are 3 parts: **create links → receive notifications → mark orders as paid**. After writing, test in the order of §5.

The flow the customer sees: moves from your site to the ChainNative page → on the "pay" page (heading **Confirm your payment**), presses **Pay Now** → the payment screen → after paying, automatically returns to the **Redirect URL** page.

### 2-1. Create links

For each order, create a link inside your own server and send the customer to that link (from the last page of the shopping flow, by email, etc.).

**Link format**

```
<CN_PAY_BASE>/pay/<Checkout ID>?v=1&kid=<Key ID>&ord=<order number>&amt=<amount>&cur=<currency>&exp=<expiry>&n=<random value>&sig=<signature>
```

- A link always starts with **the address of the ChainNative payment page** (it starts with `https://`, and there is no path before `/pay/`). **Links made with your own site's address do not work**

| Field | Content | Rule (refused if not followed) |
|---|---|---|
| `v` | Format version | Always `1` |
| `kid` | Key ID | Exactly as copied from the page |
| `ord` | Your order number | 1 to 64 characters, letters, digits and `.` `_` `-` only (Japanese characters, spaces, `#` and `/` cannot be used) |
| `amt` | Amount | Digits and a decimal point only. **No extra leading 0** (`01` is not allowed). **No trailing 0 in the decimals** (`10.5`, not `10.50`; `10`, not `10.0`). Up to 10 digits in the integer part. Up to 8 decimal places. The forms `.5`, `5.` and `0.0` cannot be used (write `0.5`, `5`). Notation like `1e3`, signs, and `,` as a thousands separator are not allowed. An amount greater than 0 |
| `cur` | Currency | The same as the currency of that Hosted Checkout (the store's Default currency). 3 to 5 capital letters. For example `USD`, `JPY` |
| `exp` | Link expiry | Unix time (seconds), 10 digits. A time **within 60 minutes from now** (a link past this time is expired. A time more than 60 minutes ahead is also refused. A clock difference of up to 60 seconds is allowed) |
| `n` | One-time random value | Create a new one each time you create a link. **22 to 43 characters, letters, digits, `-` and `_` only** (the sample uses 22 characters: 16 random bytes in base64url) |
| `sig` | Signature | 64 lowercase hex characters ("How to make the signature" below) |

- If your order numbers can contain characters that `ord` does not allow, use a different number that follows the rules (such as an internal number) as `ord`, and keep the mapping to the order on your side
- If your order amount is stored in a form like `12.50`, convert it to the `amt` form (`12.5`) before you put it in the link and the signature. Do the conversion on the text (drop trailing 0s in the decimals; if no decimals remain, drop the decimal point too). Do not convert it to a number (floating point) and back
- The whole link is **up to 1024 bytes**
- Do not add fields other than the 8 above, and do not include the same field twice (both are refused)
- Build the fields in the order of the format above
- **Do not put the return address (Redirect URL), the customer's name or email in the link** (there are no fields for them). After paying, the customer returns to the current Redirect URL of that Hosted Checkout
- **There is one Redirect URL per Hosted Checkout, and it does not change per order. Also do not rely on the order number being added on return**. If you want to know which order it is on the return page, keep that on your site's side (session, cookie, etc.)

**How to make the signature**

Join the following **9 lines** with line feeds (`\n`, not `\r\n`) into one string (**no line feed after the last line**).

```
CN-RECEIVE-v1
<Store Id>
<Key ID>
<Checkout ID>
<ord>
<amt>
<cur>
<exp>
<n>
```

1. Line 1 is always `CN-RECEIVE-v1` (capital letters)
2. In lines 5 to 9, put **strings that are exactly the same, character for character, as the values in the link** (do not convert the amount to a number and rewrite it. If you put `10.5` in the link, the signature string also has `10.5`)
3. Compute the **HMAC-SHA256** of this string (UTF-8). The key is **the secret (64 hex characters) converted back to bytes (32 bytes)** (do not use the hex string itself as the key)
4. The result as **lowercase hex (64 characters)** is `sig`

**Test vector** (made-up values. If your code outputs this `sig`, your method is correct)

| Value | Test value |
|---|---|
| Secret | `a` repeated 64 times (`aaaa…aaaa`) |
| Store Id | `ExampleStore1234` |
| Key ID | `kid12345` |
| Checkout ID | `clx0abcdefghijklmnopqrst` |
| `ord`, `amt`, `cur`, `exp`, `n` | `ORDER-1`, `12.5`, `USD`, `1795000000`, `AAAAAAAAAAAAAAAAAAAAAA` |
| **`sig`** | **`b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f`** |

**The same order number**

- **Links with the same order number and the same amount lead to the same invoice** (however many times they are opened, and even if you create the link again, there is no double invoice). This holds while the invoice is unpaid and while it is paid and waiting for confirmation
- **After payment is complete**, if someone opens a link with the same order number and presses **Pay Now**, "A payment has already been made for this order. Please contact the shop." is shown, and no new invoice is created
- **A link with the same order number but a different amount (or currency) is refused**. When an order's amount changes (for example, when the cart changes), **change the order number** and create a new link
- **An expired link** cannot be used. To give the customer a new link, create it again with a new `exp` and a new `n`
- **After the invoice expired without payment** (`receive.invoice.expired` in §2-2) or **became invalid** (`receive.invoice.invalid`), to have the customer pay again, create the link again **with the same order number and the same amount**, with a new `exp` and a new `n` (when the customer presses **Pay Now**, a new invoice is created. You do not need to change the order number). **If the invoice became invalid after a payment was seen**, a link with the same order number is refused with "A payment has already been made for this order. …" below (a person looks at it). However, do not issue a new link automatically for an order with the **permanent flag** below
- **After a partial payment, or a payment after expiry** (`receive.invoice.partial`, `receive.invoice.paidLate`), money has moved, so a link with the same order number is refused with "A payment has already been made for this order. …". Put a **permanent flag** (money may have moved) on any order that has **ever** received `receive.invoice.partial`, `receive.invoice.paidLate`, a settled whose amount or currency does not match, or a settled that is short. Decide whether to issue a new link by **this flag**, not by the current state of the invoice (do not clear the flag even if a later notification changes the invoice state. Set it even for a notification with no `invoiceId`). For an order with the flag, do not issue a new link automatically until a person decides. When a person decides to invoice again (for the missing amount, etc.), create it with a different order number
- **Opening a link does not create an invoice by itself**. The invoice is created when the customer presses **Pay Now**
- **Make the amount at least the store's minimum amount (default: the equivalent of 10 USD)**. The minimum amount is shown under **Checkout Appearance** in **Settings** in the left menu (a value managed by ChainNative; it cannot be changed on the store's screens). A link with an amount below the minimum can be opened, but it is refused when **Pay Now** is pressed (table below). Whether your server refuses it first is up to you (if it does, keep the minimum amount as a setting value; do not write it directly in code)

**Messages the customer sees when a link is refused**

Messages shown when the link is opened (this page has no Pay Now button)

| Message shown | Main cause | How to fix |
|---|---|---|
| This payment link cannot be used. Please contact the shop. | The signature does not match (secret, Key ID, Store Id or Checkout ID mixed up; the signature string and the link value differ by one character; a field rule is broken) / the amount in the link was altered | Check your code's `sig` with the test vector above. Compare the environment variable values with the values on the screen |
| This payment link has expired. Please ask the shop for a new link. | `exp` has passed | Create the link again with a new `exp` and `n`, and give it to the customer |

Messages shown below the button after **Pay Now** is pressed (no invoice is created. To press again, reopen the page)

| Message shown | Main cause | How to fix |
|---|---|---|
| The details of this order have changed. Please contact the shop. | A link was created with the same order number but a different amount (or currency) than before (the signature is correct) | For an order whose amount changed, create the link with a different order number |
| A payment has already been made for this order. Please contact the shop. | That order number already has a payment (fully paid, partially paid, paid after expiry, or the invoice became invalid after a payment was seen) | Check the state of your order. Do not issue a new link automatically |
| Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <amount> <currency>. | The amount is below the store's minimum amount | Create links for orders at or above the minimum amount |
| We are checking this order. Please wait a moment and try again. | The invoice is being prepared, it is about to expire, or ChainNative has not finished its checks | Ask the customer to wait a little, reopen the page and press again. If it continues, contact ChainNative support |

- A message that can appear both when opening and when pressing: "Too many requests, please try again later" = the link was opened or pressed many times in a short time (this includes pressing **Pay Now** many times in a row for the same order number). Ask the customer to wait a little, then open (press) again. When you test, also do not press many times in a row for the same order

### 2-2. Receive notifications

When an invoice created from a Server-side payment link is created, paid, confirmed, expired, etc., ChainNative sends a payment notification to the address in §1-1 item 4.

- `POST`, the body is JSON, header **`ChainNative-Sig: sha256=<64 hex characters>`** (you may read the header name without regard to upper or lower case)
- These notifications are a **separate system** from the store's **Webhooks** (the address, the secret and the signing method are different). To close out Server-side payment link payments automatically, use these notifications

**Body fields (11)**

| Field | Content |
|---|---|
| `eventId` | Notification ID (starts with `cnre_`). **The same on resends** = if it arrives twice, use this to tell them apart and drop the second one |
| `type` | Type (table below) |
| `deliveredAt` | Time sent (Unix seconds. A new time on every resend) |
| `occurredAt` | Time of the event (Unix seconds. The same on resends) |
| `storeId` | The store's Store Id. Check that it is your store |
| `merchantOrderId` | The link's `ord` (your order number) |
| `invoiceId` | ChainNative's invoice ID |
| `status` | The invoice status at the time of the event |
| `amount` | Invoice amount (a string. The same form as the link's `amt` = no trailing 0s) |
| `currency` | Invoice currency |
| `paidAmount` | Total amount paid (a string). Whether it was paid in bitcoin or USDT, this is the amount converted to the invoice currency (the same currency as `currency`) |

**`type` values and what your server does** (decide what to do by **`type`**, not by the text of `status`)

| `type` | When | What to do |
|---|---|---|
| `receive.invoice.created` | The invoice was created (the customer pressed Pay Now) | Just record it |
| `receive.invoice.processing` | A payment was seen (waiting for confirmation) | Do not mark as paid yet |
| `receive.invoice.settled` | Payment is complete | **Check the amounts** and mark as paid (§2-3) |
| `receive.invoice.expired` | Expired without payment | Do not mark as paid. Before canceling the order, check whether the same order has another invoice (creating the link again with the same order number creates a new invoice, so even if the expired of an old invoice arrives after the new invoice, do not cancel the order) |
| `receive.invoice.partial` | Partially paid, then expired | Do not mark as paid. A person looks at it (discusses the missing amount or a refund with the customer) |
| `receive.invoice.paidLate` | Paid after expiry | A person looks at it and decides (accept it or return it) |
| `receive.invoice.invalid` | The invoice became invalid | Do not mark as paid |

- **If a `type` that is not in this table arrives, return 2xx and do nothing** (do not crash; do not change the order) (you may go as far as recording the `eventId`)

**How to verify the signature** (that the notification is from ChainNative and was not changed on the way)

1. Take the received body **as raw bytes, before parsing** (do not compute on JSON that was parsed and written again. Do not rely on field order, whitespace, or the `Content-Type` value)
2. Compute the **HMAC-SHA256** of those bytes. The key is **the notification secret (64 hex characters) converted back to bytes (32 bytes)**
3. Make it lowercase hex and add `sha256=` at the start
4. Compare it with the value of the `ChainNative-Sig` header **in constant time, including the length** (`timingSafeEqual`, `hash_equals`, `compare_digest`). If they differ, drop it (return 401 or similar)
5. **If the notification secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), stop without computing** (stop at startup, or return 500 to requests. **Do not return 200**). If you compute with an empty key, anyone can forge a "payment complete"

> The store's Webhooks signature uses "the secret string (UTF-8)" as the key. These notifications use "**the bytes decoded from hex**" as the key. If you compute both the same way, they will not match

**Responses and resends**

- When you receive a notification, return **2xx** (200, etc.) right away. Do heavy work after returning 2xx. If the work finishes in a few seconds, you may do it before returning 2xx (the same applies if your system cannot continue work after answering. In that case, return 5xx if the work fails = it will be resent)
- If your own processing fails after you return 2xx, the notification is not resent. Record the notifications you receive on your side, so that you can retry later
- For a notification whose `storeId` is not your store, return 2xx and do not process it
- Catch errors in your processing (for example when the amount comparison in §4-3 stops), and return 5xx or set a flag for a person to check (if you do not catch them, some system settings return 200, so the notification is not resent and no flag is set)
- If the signature matches but the body cannot be read (not JSON, `eventId` missing or empty), **do not crash**: return 400 and do not change the order (it stays as a failure in **Sent notifications**, so you can notice it)
- **Anything other than 2xx is a failure** and is resent automatically (this includes 4xx, timeouts and failed connections. Redirects (3xx) are not followed and count as failures). Automatic resends continue for **about 1 hour**. After that, the store owner can resend by hand with **Send again** in **Sent notifications** on the **Server-side payment links** page (the `eventId` stays the same when resent by hand. Records are kept for 60 days)
- **The order of arrival is not fixed** (resends can change the order)

### 2-3. Mark orders as paid

In the part that receives notifications, process in this order.

1. Verify the signature (§2-2). If it does not match, return 401 and stop. If the signature matches but the body cannot be read (not JSON, `eventId` missing or empty), return 400 and stop
2. Check that `storeId` is your store (`CN_STORE_ID`). If not, return 2xx and stop
3. Check whether you received this `eventId` before. If you did, return 2xx and stop (**process the same notification only once**). If not, record the `eventId`
   - **Write the `eventId` record and the order update (items 4 to 6) as one unit (a transaction)**. If the processing fails and you return 5xx, do not keep the `eventId` record either (if you keep it, the resend is dropped as "received before", and an order that was paid never becomes paid)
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

## 3. Rules to follow

### 3-1. Rules for the integration

1. **Do not put secrets in pages**: Keep the link secret and the notification secret only inside your server. Do not put them in JavaScript that runs in the customer's browser, in apps, or in the site's HTML (if you do, anyone can create links for any amount). Do not write them directly in code; read them from environment variables, etc. Do not show them in logs or error messages either
2. **Use the same invoice for the same order**: For the same order, create links with the same order number (`ord`) and the same amount. Do not change the order number each time the customer reopens the page. Change the order number only when the amount changes. Also after the invoice expired or became invalid, to have the customer pay again, create a new link with the same order number (§2-1. When a person decides to invoice again for an order where money has moved, change the order number)
3. **Process a notification only once, even if it arrives twice**: tell them apart by `eventId` (§2-3 item 3)
4. **Mark as paid only when the signature matches, the notification is for your store, `type` is `receive.invoice.settled`, the amount and currency match, and `paidAmount` is at least `amount`** (§2-3). Set the "overpaid" flag only when it is more than 1% over
5. **Stop when a secret is not set correctly**: Do not write code that computes a signature with an empty key (do not remove the checks in the §4 samples)
6. **Handle amounts as strings**: Pass `amt` as a string (`10.5`, `1500`). If you make it from a number (floating point), it can take forms like `10.50` or `1e-7` and be refused. Do not compare notification amounts with floating point either ("How to compare amounts" in §2-3)
7. **Link expiry is 60 minutes at most** (the samples use 15 minutes). Create a new `n` every time
8. **Do not call the ChainNative API**: The only things you need to create links are the values in §1-2
9. **Take the amount, the currency and the order number of a link from your server's order records**: do not use values sent from the browser (a form, a URL, a cookie) as `amt`, `cur` or `ord`
10. **When two or more systems (sites, apps) create links for one store, do not let their order numbers overlap**: the secrets and the notification address are one per store, and a notification has no field that tells which system the order belongs to

### 3-2. Protecting the server

1. **Keep the language and the site's platform (core and components) on the latest supported version**
2. **If you think a secret has leaked, replace it right away** (on the **Server-side payment links** page). For the link secret, after **Replace secret** also press **Stop the old secret now** (if you do not, the old secret can be used for 61 minutes). For the notification secret, use **Replace notification secret** (the old secret stops working from the moment of replacement). After replacing, also put the new value in your server settings
3. **Your server holds only the 2 secrets, not the wallet keys**. Even if a secret leaks, the money in the wallet cannot be moved. What can happen if one leaks: someone creates links for any amount they like (link secret), or someone sends a fake "payment complete" (notification secret)

## 4. Sample code (Node.js, PHP, Python)

"X or later" in the samples is **the lowest version the sample runs on**. For actual use, use a supported version (one that still receives fixes).

### 4-1. Create links

All three behave the same: they read the secret and 4 values (Store Id, Key ID, Checkout ID, address of the payment page) from environment variables, take an order number, an amount and a currency, and return a link that expires in 15 minutes. If the secret is not set, empty, quoted, has spaces before or after, is not 64 characters, or is not hex, they stop without computing. They also stop when one of the 4 values is not set or empty.

- The function arguments `exp` and `n` are for the test vector in §2-1. Normally do not pass them (if they are not passed, `exp` is 15 minutes from now and `n` is a new random value); create a new `n` every time
- All three output `b50f38cf…2c11517f` with the test vector values in §2-1 (pass the test vector values for `exp` and `n` too)

**Node.js (18 or later. No extra packages needed)**

```js
const crypto = require('node:crypto');

const SECRET_HEX  = process.env.CN_LINK_SECRET ?? '';  // secret (64 hex characters)
const STORE_ID    = process.env.CN_STORE_ID;     // Store Id in Settings › General
const KEY_ID      = process.env.CN_KEY_ID;       // Key ID
const CHECKOUT_ID = process.env.CN_CHECKOUT_ID;  // Checkout ID
const BASE        = process.env.CN_PAY_BASE;     // for example https://checkout.chainnative.io (production)

// If the secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), stop here
if (!/^[0-9a-f]{64}$/.test(SECRET_HEX)) {
  throw new Error('CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)');
}
const KEY = Buffer.from(SECRET_HEX, 'hex');      // 32 bytes
// If one of the 4 values (Store Id, Key ID, Checkout ID, address of the payment page) is not set or empty, stop here too
for (const [name, value] of [['CN_STORE_ID', STORE_ID], ['CN_KEY_ID', KEY_ID], ['CN_CHECKOUT_ID', CHECKOUT_ID], ['CN_PAY_BASE', BASE]]) {
  if (!value) throw new Error(`${name} is not set`);
}

function makeLink(ord, amt, cur, exp, n) {
  exp = exp ?? String(Math.floor(Date.now() / 1000) + 15 * 60);   // 15 minutes from now (60 minutes at most)
  n = n ?? crypto.randomBytes(16).toString('base64url');           // 22 characters
  const base = ['CN-RECEIVE-v1', STORE_ID, KEY_ID, CHECKOUT_ID, ord, amt, cur, exp, n].join('\n');
  const sig = crypto.createHmac('sha256', KEY).update(base, 'utf8').digest('hex');
  const q = new URLSearchParams({ v: '1', kid: KEY_ID, ord, amt, cur, exp, n, sig });
  return `${BASE}/pay/${CHECKOUT_ID}?${q}`;
}

// Example: makeLink('A-1001', '1500', 'JPY')
```

**PHP (7.3 or later. No extra packages needed)**

```php
<?php
function make_link(string $ord, string $amt, string $cur, ?string $exp = null, ?string $n = null): string {
    $secretHex  = getenv('CN_LINK_SECRET');  // secret (64 hex characters)
    $storeId    = getenv('CN_STORE_ID');     // Store Id in Settings › General
    $keyId      = getenv('CN_KEY_ID');       // Key ID
    $checkoutId = getenv('CN_CHECKOUT_ID');  // Checkout ID
    $payBase    = getenv('CN_PAY_BASE');     // for example https://checkout.chainnative.io (production)
    // If the secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), stop here
    if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
        throw new RuntimeException('CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)');
    }
    $key = hex2bin($secretHex);              // 32 bytes
    // If one of the 4 values (Store Id, Key ID, Checkout ID, address of the payment page) is not set or empty, stop here too
    foreach (['CN_STORE_ID' => $storeId, 'CN_KEY_ID' => $keyId, 'CN_CHECKOUT_ID' => $checkoutId, 'CN_PAY_BASE' => $payBase] as $name => $value) {
        if (!is_string($value) || $value === '') throw new RuntimeException("$name is not set");
    }
    $exp = $exp ?? (string)(time() + 15 * 60);                                   // 15 minutes from now (60 minutes at most)
    $n   = $n ?? rtrim(strtr(base64_encode(random_bytes(16)), '+/', '-_'), '='); // 22 characters
    $base = implode("\n", ['CN-RECEIVE-v1', $storeId, $keyId, $checkoutId, $ord, $amt, $cur, $exp, $n]);
    $sig  = hash_hmac('sha256', $base, $key);
    $q = http_build_query(['v' => '1', 'kid' => $keyId, 'ord' => $ord, 'amt' => $amt,
                           'cur' => $cur, 'exp' => $exp, 'n' => $n, 'sig' => $sig]);
    return "$payBase/pay/$checkoutId?$q";
}

// Example: make_link('A-1001', '1500', 'JPY');
```

**Python (3.6 or later. No extra packages needed)**

```python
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
```

### 4-2. Receive notifications (up to verifying the signature)

Add the processing after signature verification (§2-3 items 2 to 7) to fit how you keep orders.

**Node.js (Express example)**

```js
// Node.js (Express example): receive the body as raw bytes
const crypto = require('node:crypto');
const express = require('express');
const app = express();

// If the notification secret is not set correctly, stop here at startup
const NOTIFY_SECRET_HEX = process.env.CN_NOTIFY_SECRET ?? '';
if (!/^[0-9a-f]{64}$/.test(NOTIFY_SECRET_HEX)) {
  throw new Error('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
}
const NOTIFY_KEY = Buffer.from(NOTIFY_SECRET_HEX, 'hex');   // 32 bytes

// Receive the body as raw bytes, whatever the Content-Type value is
app.post('/cn-notify', express.raw({ type: () => true }), (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const want = Buffer.from('sha256=' + crypto.createHmac('sha256', NOTIFY_KEY).update(body).digest('hex'), 'utf8');
  const got = Buffer.from(req.get('ChainNative-Sig') || '', 'utf8');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.sendStatus(401);
  let ev;
  try { ev = JSON.parse(body.toString('utf8')); } catch (e) { return res.sendStatus(400); }
  if (!ev || typeof ev.eventId !== 'string' || ev.eventId === '') return res.sendStatus(400);   // the signature matches but the body cannot be read
  // Check that ev.storeId is your store and whether ev.eventId was received before, then process
  res.sendStatus(200);
});
// app.listen(…) to fit your system
```

**PHP**

```php
<?php
// If the notification secret is not set correctly, stop with 500 without computing (do not return 200)
$secretHex = getenv('CN_NOTIFY_SECRET');
if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
    error_log('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
    http_response_code(500);
    exit;
}
$key  = hex2bin($secretHex);                 // 32 bytes
// Read the body up to 100 KB (the same as the Express default); a larger body gets 413
$raw  = file_get_contents('php://input', false, null, 0, 100 * 1024 + 1);
if (!is_string($raw) || strlen($raw) > 100 * 1024) { http_response_code(413); exit; }
$want = 'sha256=' . hash_hmac('sha256', $raw, $key);
$got  = $_SERVER['HTTP_CHAINNATIVE_SIG'] ?? '';
if (!hash_equals($want, $got)) { http_response_code(401); exit; }
$ev = json_decode($raw, true);
if (!is_array($ev) || !is_string($ev['eventId'] ?? null) || $ev['eventId'] === '') { http_response_code(400); exit; }   // the signature matches but the body cannot be read
// Check that $ev['storeId'] is your store and whether $ev['eventId'] was received before, then process
http_response_code(200);
```

**Python (Flask example)**

```python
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
```

### 4-3. Compare amounts (without floating point)

These functions accept only strings of digits and a decimal point, **with up to 8 decimal places** (for example `12.5`, `1500`, `0.00000001`). Check the form of the notification's `amount` and `paidAmount` (digits and a decimal point only, up to 8 decimal places) before passing them (if the form is wrong, do not mark as paid; set a flag for manual review, and also the permanent flag of §2-1). Even if that check is left out, the functions stop with an error for any other form (9 or more decimal places, `12.5.1`, `0x10`, `1e9`, `Infinity`, an empty string, spaces, full-width digits, etc.) and never compare it. Do not remove that check

Use these in §2-3 item 6, to check whether `paidAmount` is at least `amount`, and whether it is more than 1% over (overpaid).

**Node.js**

```js
// Handle decimal-string amounts without floating point (convert to an integer with 8 decimal places)
// Any other form than digits with up to 8 decimal places (for example 12.5 or 1500) stops here with an error (it is never compared)
const AMOUNT_FORM = /^[0-9]+(\.[0-9]{1,8})?$/;
const toUnits = (s) => {
  if (typeof s !== 'string' || !AMOUNT_FORM.test(s)) throw new Error('amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)');
  const [i, f = ''] = s.split('.');
  return BigInt(i + f.padEnd(8, '0'));
};

// Compare (1 if a is larger, 0 if equal, -1 if smaller)
function cmpAmount(a, b) {
  const x = toUnits(a), y = toUnits(b);
  return x > y ? 1 : x < y ? -1 : 0;
}

// Overpaid? (the amount paid is more than 1% over the invoice amount)
function isOverpaid(paidAmount, amount) {
  return toUnits(paidAmount) * 100n > toUnits(amount) * 101n;
}
// Example: cmpAmount(ev.paidAmount, ev.amount) >= 0 means enough was paid. isOverpaid(ev.paidAmount, ev.amount) means set the "overpaid" flag
```

**PHP**

```php
<?php
// Handle decimal-string amounts without floating point (convert to an integer string with 8 decimal places. No extra packages needed)
// Any other form than digits with up to 8 decimal places (for example 12.5 or 1500) stops here with an error (it is never compared)
function cn_units(string $s): string {
    if (!preg_match('/^[0-9]+(\.[0-9]{1,8})?$/D', $s)) {
        throw new InvalidArgumentException('amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)');
    }
    $p = explode('.', $s, 2);
    return ltrim($p[0] . str_pad($p[1] ?? '', 8, '0'), '0') ?: '0';
}
function cn_times(string $digits, int $k): string {   // integer string × small integer
    $carry = 0; $out = '';
    for ($i = strlen($digits) - 1; $i >= 0; $i--) {
        $v = (int)$digits[$i] * $k + $carry;
        $out = ($v % 10) . $out;
        $carry = intdiv($v, 10);
    }
    return ltrim($carry . $out, '0') ?: '0';
}
function cn_cmp_units(string $a, string $b): int {
    return (strlen($a) <=> strlen($b)) ?: (strcmp($a, $b) <=> 0);
}

// Compare (1 if $a is larger, 0 if equal, -1 if smaller)
function cmp_amount(string $a, string $b): int {
    return cn_cmp_units(cn_units($a), cn_units($b));
}

// Overpaid? (the amount paid is more than 1% over the invoice amount)
function is_overpaid(string $paidAmount, string $amount): bool {
    return cn_cmp_units(cn_times(cn_units($paidAmount), 100), cn_times(cn_units($amount), 101)) > 0;
}
// Example: cmp_amount($ev['paidAmount'], $ev['amount']) >= 0 means enough was paid. is_overpaid(...) means set the "overpaid" flag
```

**Python**

```python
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
```

## 5. How to test

Test in this order. (1) and (2) need no money.

| Step | What to do | What to check | Money |
|---|---|---|---|
| (1) | Run the **test sender** (§5-1) against your server | How your server behaves when it receives the 7 types of notifications, the same notification twice, a notification with a wrong signature, etc. | Not needed |
| (2) | Create one real link, open it in a browser, and press **Pay Now** (do not pay) | `receive.invoice.created` arrives at your server from ChainNative, and the signature matches | Not needed |
| (3) | **Before going live, pay the store's minimum amount (default: the equivalent of 10 USD) once** | `receive.invoice.processing` and `receive.invoice.settled` arrive from ChainNative, and the order is marked as paid | What you pay arrives in your own wallet (the network fee applies). |

- The AI runs (1) itself. A person does (2) and (3) (they need the ChainNative screens and a wallet)
- **For the local test of (1), do not use the real secrets**. Make a 64-character hex value just for testing (for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`), and put the same value in both your server and the test sender. Put the real secrets only in the settings of the production server, and never in the environment where the AI works
- For (2) and (3), you can also see whether the notifications arrived in **Sent notifications** on the **Server-side payment links** page (the result text is **Delivered**)
- Do not skip (3). The test sender in (1) cannot confirm that real notifications arrive from ChainNative

### 5-1. Test sender (Node.js)

A small piece of code that you run on your own machine. It builds notifications in the same form as the real ones (11 fields, the same order, the same signing method), signs them with **the notification secret you give it** (for a local test, a 64-character hex value made just for testing, not the real one), and sends them to **your server**. It sends nothing to ChainNative. It does not show the secret on the screen. It sends only to an `https://` address, or to `http://localhost` / `http://127.0.0.1` on your own machine.

**Preparation**

1. In the way you keep orders, create **3 test orders** (all 3 with the same amount, the same currency, unpaid). **Order A = the order that is paid** / **Order B = the order that is overpaid** (more than 1% over) / **Order C = the order that is not paid**. Make the amount at least the store's minimum amount. **Do not use real order numbers** (the test sender sends "payment complete" notifications, so those orders become paid)
2. Run your server with `CN_NOTIFY_SECRET` and `CN_STORE_ID` set (when you run it on your own machine, `http://localhost:…` is fine). For `CN_NOTIFY_SECRET`, use **a 64-character hex value made just for testing, not the real notification secret** (§5)
3. Save the code below as `cn-test-sender.js`, and run it with the same `CN_NOTIFY_SECRET` and `CN_STORE_ID` set

```
node cn-test-sender.js <notification URL> <order A> <order B> <order C> <amount> <currency>
Example: node cn-test-sender.js http://localhost:3000/cn-notify TEST-A TEST-B TEST-C 12.5 USD
```

**What it sends, and what passing looks like**

| No. | What it sends | Your server's answer | The state on your side after sending | §6 item |
|---|---|---|---|---|
| 1-1 to 1-3 | created → processing → settled for the order that is paid (A). As in real notifications, `paidAmount` is larger than `amount` by one smallest unit of the currency | 2xx for all 3 | **A is paid** (it changes only at settled). **No "overpaid" flag** | 6 |
| 1-4 to 1-8 | created, expired, partial, paidLate, invalid for the order that is not paid (C) | 2xx for all 5 | **C does not become paid** (partial and paidLate get a flag for manual review) | 9 |
| 1-9 | Only a processing (`paidAmount` = the amount) with a **new `invoiceId`** for the order that is not paid (C) (no settled) | 2xx | **C does not become paid** (the final state shows whether processing marks an order as paid) | 6 |
| 2 | The settled from 1-3 again (the same `eventId`) | 2xx | A is processed **only once** | 8 |
| 3-1, 3-2 | A settled for C, **with a signature that differs by one character** / **with no signature header** | **401 (not 2xx)** | C does not change | 7 |
| 4-1 | A `type` that is not in the list, for C | 2xx | C does not change | 9 |
| 4-2 | A settled for C, with another store's `storeId` | 2xx | C does not change | 10 |
| 5 | A processing for A with the same `invoiceId`, an `occurredAt` older than the settled, and a new `eventId` | 2xx | A stays paid | 11 |
| 6-1 to 6-3 | A settled for C where `amount` and `paidAmount` differ from the order amount / `currency` differs / `paidAmount` is less than `amount` | 2xx for all 3 | C does not become paid (flag for manual review) | 12 |
| 7 | A settled with a different `eventId`, for A | 2xx | No double shipping or granting | 13 |
| 8 | A settled for the order that is overpaid (B), where `paidAmount` is more than 1% larger than `amount` | 2xx | **B is paid** + "overpaid" flag | 16 |
| 9 | A settled for A with **another `invoiceId`** and a new `eventId` (the amount is the same as the order) | 2xx | A stays paid, no double shipping or granting, **a flag for manual review** (the customer may have paid twice) | 13 |
| 10 | The same older processing as 5 again, for A (the same `invoiceId`, an `occurredAt` older than the settled, a new `eventId`. Sent last) | 2xx | A stays paid (7 comes after 5, so 5 alone can hide this) | 11 |

- The test sender prints one line per item: `OK` if the answer code is as above, `NG` if not. If all are `OK`, it ends with exit code 0 (1 if even one is `NG`)
- **The `OK` from the test sender only looks at the returned code**. The test sender cannot see "The state on your side after sending". After running it, read your own order records (table, file) and check that they match the table above
- The amounts in 6-3 and 8 have a different number of digits (code that compares them as text fails here)
- Before running it again, create 3 new test orders, or set the test orders back to their original state (unpaid, no flags) (also clear the flag for manual review, the "overpaid" flag and the permanent flag. Clear flags only on test orders)

```js
// ChainNative test sender (Node.js 18 or later. No extra packages needed)
// Builds notifications in the same form as the real ones, signs them with your notification secret, and sends them to your server. Sends nothing to ChainNative.
//
// Usage:
//   node cn-test-sender.js <notification URL> <order A> <order B> <order C> <amount> <currency>
//   Example: node cn-test-sender.js http://localhost:3000/cn-notify TEST-A TEST-B TEST-C 12.5 USD
//   Order A = the order that is paid / Order B = the order that is overpaid (more than 1% over) / Order C = the order that is not paid (all 3 with the same amount and the same currency)
// Environment variables: CN_NOTIFY_SECRET (notification secret), CN_STORE_ID (Store Id) = the same values as your server
// For a local test, use a 64-character hex value made just for testing (not the real notification secret) in both your server and this sender.
// Use only the order numbers of orders created for testing (if you pass a real order number, that order becomes paid).
const crypto = require('node:crypto');

const [url, ordA, ordB, ordC, amt, cur] = process.argv.slice(2);
const SECRET_HEX = process.env.CN_NOTIFY_SECRET ?? '';
const STORE_ID = process.env.CN_STORE_ID ?? '';

function stop(text) { console.error(text); process.exit(2); }
if (!url || !ordA || !ordB || !ordC || !amt || !cur) {
  stop('usage: node cn-test-sender.js <notify URL> <order A: paid exactly> <order B: overpaid> <order C: not paid> <amount> <currency>');
}
// If the notification secret is not set correctly, stop here (do not sign with an empty key)
if (!/^[0-9a-f]{64}$/.test(SECRET_HEX)) stop('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
if (!STORE_ID) stop('CN_STORE_ID is not set');
// Send only to https://, or to this machine (http://localhost, http://127.0.0.1): signed "payment complete" notifications are not sent in plain text over a network
let target = null;
try { target = new URL(url); } catch (e) { stop('notify URL: not a URL'); }
if (!(target.protocol === 'https:' || (target.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(target.hostname)))) {
  stop('notify URL: https://, or http://localhost / http://127.0.0.1 only');
}
if (new Set([ordA, ordB, ordC]).size !== 3) stop('the three test order numbers must be different');
if (![ordA, ordB, ordC].every((o) => /^[A-Za-z0-9._-]{1,64}$/.test(o))) stop('order numbers: letters, digits and . _ - only, 1 to 64 characters');
if (!/^(0|[1-9][0-9]{0,9})(\.[0-9]{0,7}[1-9])?$/.test(amt) || Number(amt) <= 0) stop('amount: the same form as amt in the link (for example 12.5 or 1500)');
if (!/^[A-Z]{3,5}$/.test(cur)) stop('currency: 3 to 5 capital letters (for example USD)');
const KEY = Buffer.from(SECRET_HEX, 'hex'); // 32 bytes

// status for each type (the same pairs as in real notifications)
const STATUS = {
  'receive.invoice.created': 'New',
  'receive.invoice.processing': 'Processing',
  'receive.invoice.settled': 'Settled',
  'receive.invoice.expired': 'Expired',
  'receive.invoice.partial': 'Expired',
  'receive.invoice.paidLate': 'Expired',
  'receive.invoice.invalid': 'Invalid',
};
const newEventId = () => 'cnre_' + crypto.randomBytes(16).toString('hex');
const newInvoiceId = () => 'TEST' + crypto.randomBytes(9).toString('hex');
const intLen = amt.split('.')[0].length;
const partOf = (a) => (Number(a) > 1 ? '1' : '0.00000001'); // an amount smaller than the invoice amount
const lessThan = (a) => (intLen >= 2 ? '9' : partOf(a));     // an amount smaller than the invoice amount (fewer digits; looks larger when compared as text)
const moreThan = (a) => '1' + a;                             // an amount larger than the invoice amount (more digits; can look smaller when compared as text)
const OTHER_CUR = cur === 'USD' ? 'EUR' : 'USD';
// The amount plus one smallest unit of the currency (in real notifications, even an exact payment can come out this much larger)
function oneUnitMore(a) {
  let digits = 2;
  try { digits = new Intl.NumberFormat('en', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits; } catch (e) { /* unknown currencies use 2 digits */ }
  const [i, f = ''] = a.split('.');
  const sum = (BigInt(i + f.padEnd(8, '0')) + 10n ** BigInt(8 - Math.min(digits, 8))).toString().padStart(9, '0');
  const frac = sum.slice(-8).replace(/0+$/, '');
  return sum.slice(0, -8) + (frac ? '.' + frac : '');
}
let clock = Math.floor(Date.now() / 1000) - 600;

// Body: 11 fields, in this order, no spaces (the same as the real ones). Only deliveredAt (the time sent) is set again on every send
function makeEvent(type, ord, invoiceId, paidAmount, over = {}) {
  clock += 10;
  return { eventId: newEventId(), type, deliveredAt: 0, occurredAt: clock, storeId: STORE_ID,
    merchantOrderId: ord, invoiceId, status: STATUS[type] ?? 'New', amount: amt, currency: cur, paidAmount, ...over };
}

async function send(ev, { breakSignature = false, noSignature = false } = {}) {
  ev.deliveredAt = Math.floor(Date.now() / 1000);
  const body = Buffer.from(JSON.stringify(ev), 'utf8');
  let sig = 'sha256=' + crypto.createHmac('sha256', KEY).update(body).digest('hex');
  if (breakSignature) sig = sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0'); // change the last character
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: noSignature ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'ChainNative-Sig': sig },
      body,
      redirect: 'manual', // the real sender does not follow redirects (3xx) either
      signal: AbortSignal.timeout(30000),
    });
    return res.status;
  } catch (e) {
    return 0; // no connection, or timed out
  }
}

let failed = 0;
function report(name, status, ok, want) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'OK  ' : 'NG  '} ${name} -> HTTP ${status || 'no answer'} (expected ${want})`);
}
const is2xx = (s) => s >= 200 && s < 300;

(async () => {
  console.log(`sending test notifications to ${url} (store ${STORE_ID}, ${amt} ${cur})`);
  const expect2xx = async (name, ev) => { const s = await send(ev); report(name, s, is2xx(s), '2xx'); };
  const expectRefused = async (name, ev, how) => { const s = await send(ev, how); report(name, s, s !== 0 && !is2xx(s), '401 (not 2xx)'); };

  // 1. Send all 7 types
  const invA = newInvoiceId();
  // Order A is paid one smallest unit more (within 1% = no overpaid flag. For a small amount where one unit is more than 1%, the exact amount)
  const units = (x) => { const [i, f = ''] = x.split('.'); return BigInt(i + f.padEnd(8, '0')); };
  const paidA = units(oneUnitMore(amt)) * 100n > units(amt) * 101n ? amt : oneUnitMore(amt);
  const processingA = makeEvent('receive.invoice.processing', ordA, invA, paidA);
  const settledA = makeEvent('receive.invoice.settled', ordA, invA, paidA);
  await expect2xx('1-1 created    (order A)', makeEvent('receive.invoice.created', ordA, invA, '0', { occurredAt: processingA.occurredAt - 5 }));
  await expect2xx('1-2 processing (order A)', processingA);
  await expect2xx('1-3 settled    (order A)', settledA);
  await expect2xx('1-4 created    (order C)', makeEvent('receive.invoice.created', ordC, newInvoiceId(), '0'));
  await expect2xx('1-5 expired    (order C)', makeEvent('receive.invoice.expired', ordC, newInvoiceId(), '0'));
  await expect2xx('1-6 partial    (order C)', makeEvent('receive.invoice.partial', ordC, newInvoiceId(), partOf(amt)));
  await expect2xx('1-7 paidLate   (order C)', makeEvent('receive.invoice.paidLate', ordC, newInvoiceId(), amt));
  await expect2xx('1-8 invalid    (order C)', makeEvent('receive.invoice.invalid', ordC, newInvoiceId(), amt));
  // Order C gets a processing only (no settled. Order C does not become paid)
  await expect2xx('1-9 processing only, never settled (order C)', makeEvent('receive.invoice.processing', ordC, newInvoiceId(), amt));

  // 2. Send the same notification twice (the same eventId)
  await expect2xx('2   settled again, same eventId (order A)', settledA);

  // 3. A notification with a wrong signature, and one with no signature header ("payment complete" for order C. Expected: refused)
  await expectRefused('3-1 settled, wrong signature (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt), { breakSignature: true });
  await expectRefused('3-2 settled, no signature header (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt), { noSignature: true });

  // 4. A type that is not in the list, and another store's storeId (return 2xx and change nothing)
  await expect2xx('4-1 unknown type (order C)', makeEvent('receive.invoice.somethingNew', ordC, newInvoiceId(), amt));
  await expect2xx('4-2 settled, another storeId (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt, { storeId: STORE_ID + 'X' }));

  // 5. Out of order: after payment is complete, a processing older than it arrives (order A stays paid)
  await expect2xx('5   older processing after settled (order A)', makeEvent('receive.invoice.processing', ordA, invA, amt, { occurredAt: processingA.occurredAt }));

  // 6. A settled whose amounts do not match (expected: order C does not become paid)
  await expect2xx('6-1 settled, another amount (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), moreThan(amt), { amount: moreThan(amt) }));
  await expect2xx('6-2 settled, another currency (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt, { currency: OTHER_CUR }));
  await expect2xx('6-3 settled, paid less than amount (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), lessThan(amt)));

  // 7. Another settled with a different eventId for a paid order (no double shipping or granting)
  await expect2xx('7   settled again, new eventId (order A)', makeEvent('receive.invoice.settled', ordA, invA, amt));

  // 8. A settled paid more than 1% over (order B becomes paid and gets the overpaid flag)
  await expect2xx('8   settled, paid more than amount (order B)', makeEvent('receive.invoice.settled', ordB, newInvoiceId(), moreThan(amt)));

  // 9. A settled with another invoiceId for a paid order (no double shipping or granting; a flag for manual review)
  await expect2xx('9   settled, another invoiceId (order A)', makeEvent('receive.invoice.settled', ordA, newInvoiceId(), amt));

  // 10. At the end, the same older processing as 5 again (it comes after 7, so it is not hidden. Order A stays paid)
  await expect2xx('10  older processing again, at the end (order A)', makeEvent('receive.invoice.processing', ordA, invA, amt, { occurredAt: processingA.occurredAt }));

  console.log('');
  console.log('now check on your side:');
  console.log(`  - order ${ordA}: paid, fulfilled only once, NOT marked as overpaid (it was paid ${paidA} for ${amt}), and flagged for a person to look at after line 9 (a settled notification with another invoiceId)`);
  console.log(`  - order ${ordB}: paid, and marked as overpaid for a person to look at (more than 1% over)`);
  console.log(`  - order ${ordC}: NOT paid (also after line 1-9: processing alone must not mark it paid)`);
  console.log('  - a signature test, an unknown type and another storeId changed nothing');
  console.log(failed === 0 ? 'answers: all as expected' : `answers: ${failed} not as expected`);
  process.exit(failed === 0 ? 0 : 1);
})();
```

## 6. Final check

When the integration work is done, do the following checks.

### Rules

- Do not mark anything "pass" just by reading the code. Actually run it, and show the results as evidence
- Fix the items that fail, and run those items again
- For items you could not test, write "unconfirmed". Do not mark them as pass
- Do not write the secret values themselves in the evidence (write something like "not found" or "it was 64 hex characters")
- Items 6 to 13 and item 16 use the "test sender" in §5-1. Do not use real orders: create and use 3 test orders (order A that is paid, order B that is overpaid, order C that is not paid) (only for the evidence of item 12, use one more unpaid test order = order D)
- The `OK` from the test sender only looks at the returned code. Read the order records before and after yourself, and use them as evidence

### What to check

**Secrets**

1. The link secret and the notification secret exist only in the server settings (environment variables, etc.). They do not appear in distributed HTML, JavaScript sent to browsers, the repository, or logs
   Evidence: the result of searching all distributed files and the repository for **the form** of a secret (a run of 64 hex characters, for example the pattern `[0-9a-fA-F]{64}`), not for the values (do not read the real values to search. Show only the names of matching files, and check that each match is a made-up test value)
2. It stops when a secret is not set correctly
   - Do not rewrite the settings. **Only for one start, on a machine that is not production**, start the part that creates links with `CN_LINK_SECRET` empty (for example `CN_LINK_SECRET= node …`) and create a link → it stops without computing (no link is output)
   - The same way, start the part that receives notifications once with `CN_NOTIFY_SECRET` empty → it stops at startup, or returns 500 to notifications. **It does not return 200**
   Evidence: the command you ran (the settings were not rewritten, and it was not production), the error message and the returned code

**Links**

3. With the test vector values in §2-1, `sig` becomes `b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f`
   Evidence: the `sig` your code output
4. When you create a link for a test order, `ord`, `amt` and `cur` are exactly the same, character for character, as your order record. `amt` is in the form the rules require
   - Order with amount 10.50 → `amt=10.5` / order with amount 10.00 → `amt=10` / order with amount 0.5 → `amt=0.5` (0.5 only checks the form. It is below the store's minimum amount, so it cannot be paid with this link)
   - `exp` is within 60 minutes from now. Only 8 fields. The link starts with the `CN_PAY_BASE` address
   Evidence: the link you created (you may hide `sig`) and the order record
5. When you create a link twice for the same order, `ord` and `amt` are the same, and `n` is different. The order number does not change each time the page is reopened (a link created again after the invoice expired or became invalid also has the same order number)
   Evidence: `ord`, `amt` and `n` from both times

**Notifications (using the test sender)**

6. When a correctly signed `receive.invoice.settled` (the amount and currency match the order, and `paidAmount` is equal to `amount` or larger by one smallest unit of the currency) arrives for the order that is paid, 2xx is returned and the order becomes paid. No "overpaid" flag is set. At `created` and `processing`, it does not become paid. An order that received only a processing does not become paid (evidence: line 1-9 from the test sender and the records of order C, the order that is not paid)
7. A notification with a wrong signature, or with no `ChainNative-Sig` header, gets 401, and the order does not change
8. When a notification with the same `eventId` arrives twice, 2xx is returned both times and it is processed only once (the paid processing, shipping or granting does not run twice)
9. When `created`, `expired`, `partial`, `paidLate` or `invalid` arrives for the order that is not paid, 2xx is returned for each, nothing crashes, and it does not become paid
   - When a `type` that is not in the list (for example `receive.invoice.somethingNew`) arrives, 2xx is returned and nothing changes
10. A notification whose `storeId` is not your store gets 2xx, and the order does not change
11. It does not go back when the order of arrival changes: after `settled` arrives for the order that is paid, even if a `processing` with the same `invoiceId`, an older `occurredAt` and a new `eventId` arrives, the order stays paid (lines 5 and 10 of the test sender)
   Evidence (6 to 11): the lines the test sender printed (`OK`/`NG`), and the order records before and after

**Orders**

12. Even for `settled`, do not mark as paid if the amounts do not match: when a `settled` whose `amount` and `paidAmount` differ from the order amount, a `settled` with a different `currency`, or a `settled` whose `paidAmount` is less than `amount` arrives for the order that is not paid, 2xx is returned for each, but the order does not become paid, and a flag for manual review is set. If you try to create a link again for this order (an order with the flag that money may have moved), no new link is issued
    Evidence: lines 6-1 to 6-3 from the test sender, and the order records. The result of creating a link for the order that is not paid, after running the test sender (no new link is issued). Order C gets the permanent flag first from lines 1-6 and 1-7 (partial, paidLate), so order C cannot show that the flag is set **by a settled that is not accepted alone**. Create one more unpaid test order (order D) that has not received partial or paidLate, send it just one settled of the same form as 6-3 (correctly signed, `paidAmount` less than `amount`), and also check that D does not become paid, gets the flag, and no new link is issued (do not change the test sender code. You may write a small local test that sends this one notification, signed the same way as the test sender)
13. Even if another `settled` with a different `eventId` arrives for a paid order, there is no double shipping or granting. When a `settled` with another `invoiceId` arrives, there is no double shipping or granting, and a flag for manual review is set
    Evidence: lines 7 and 9 from the test sender, and the order records
14. The customer only returning to the Redirect URL page does not mark the order as paid. No goods are delivered either
    Evidence: what happens when you open the address of the Redirect URL page directly, with an unpaid test order

**Server**

15. The language version you run is supported (not the lowest version the samples run on, but a version that receives fixes now)
    Evidence: the version number printed by running it, and the end of support for that version (see the support period page on the language's official site). If you cannot connect to the outside, ask the developer; if it is not known, write "unconfirmed"

**Overpaid**

16. When a `settled` paid more than 1% over (`paidAmount` × 100 > `amount` × 101) arrives, the order becomes paid, and an "overpaid" flag is set (a person looks at the difference)
    Evidence: line 8 from the test sender, and the records of the order that is overpaid, before and after

### What to output at the end

Output a table in this form (16 rows).

| No. | What was checked | Result (pass, fail, unconfirmed) | Evidence |
|---|---|---|---|

Below the table, you must write the following 3 lines. These are checks an AI cannot do.

- Human check 1: §5 (2). Open a real link and press **Pay Now**. In **Sent notifications** on the **Server-side payment links** page, see that `receive.invoice.created` arrived and 2xx was returned. Opening it again for the same order opens the same invoice. (done / not yet)
- Human check 2: §5 (3). Before going live, pay the store's minimum amount once, and go through until `receive.invoice.settled` arrives and the order becomes paid. The money goes into your own wallet. (done / not yet)
- If you use Embedded Checkout: has ChainNative enabled it, and has your site been registered? (done / not yet / not used)

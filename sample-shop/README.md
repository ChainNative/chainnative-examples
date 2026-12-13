# Sample shop (Node.js + Express)

[日本語](README.ja.md)

> **This is a sample, not a shop for production use.** It shows, in the smallest form that runs, how the parts of a Server-side payment link integration fit together. Copy it and run it on your own machine. ChainNative does not run this shop as a public demo.

The sample happens to be Node.js. **The steps are the same in any language** (see [`../payment-link/`](../payment-link/) and [`../payment-notifications/`](../payment-notifications/) for PHP and Python).

## What it does

One product → create an order → create a payment link and send the customer to the payment page → receive Payment notifications and mark the order as paid → on the return page (the Redirect URL page), show the current state of the order.

There is no login, no stock and no admin screen. Orders are kept in one file, `orders.json`. Payment inside your own page (Embedded Checkout) is not included.

| Path | What it does |
|---|---|
| `GET /` | Product page with a **Buy** button |
| `POST /orders` | Creates an order, remembers it in a cookie, and goes to `/pay` |
| `GET /pay` | Creates the payment link for the order and redirects to the ChainNative payment page. The same order always gets the same `ord` and `amt`; `exp` and `n` are new every time. After the invoice expired or became invalid without payment, the same order number is used again (ChainNative creates a new invoice when the customer presses **Pay Now**). After money may have moved (partial, paid after expiry, a settled that was not accepted), no new link is issued (409; a person decides) |
| `POST /cn-notify` | Receives Payment notifications (signature → store → `eventId` → order → invoice state → amounts) |
| `GET /return` | The Redirect URL page. Shows the current state only. **Returning here does not mark anything as paid** |

| File | What it is |
|---|---|
| `server.js` | The shop. The secret check and the signature check are the same lines as `../payment-notifications/node/receive.js` |
| `cn-link.js` | The same code as `../payment-link/node/make-link.js`, plus one `module.exports` line |
| `cn-amount.js` | The same code as `../payment-notifications/node/compare-amount.js`, plus one `module.exports` line |
| `test.js` | Automatic test (`npm test`). Uses made-up values only |

## Run it

Node.js 18 or later (use a version that still receives fixes).

1. On the ChainNative screens, create a Hosted Checkout of the type **Server-side payment link**, create the link secret and the notification secret, and set the notification address (see the integration kit, §1)
   - Set the **Redirect URL** to `https://<your shop>/return`
   - The notification address must be an `https://` address reachable from outside that reaches `/cn-notify` of this shop
2. Set the environment variables. **Put the 2 secrets in yourself** (do not paste them into email, chat or a conversation with an AI, and do not put them in the repository. If you keep them in a settings file, put it where it cannot be read from the web and where it does not go into the repository)

   | Name | Content |
   |---|---|
   | `CN_LINK_SECRET` | Link secret (64 hex characters) |
   | `CN_NOTIFY_SECRET` | Notification secret (64 hex characters; not the same as the link secret) |
   | `CN_STORE_ID` | Store Id |
   | `CN_KEY_ID` | Key ID |
   | `CN_CHECKOUT_ID` | Checkout ID |
   | `CN_PAY_BASE` | Address of the payment page (production: `https://checkout.chainnative.io`; no `/` at the end) |
   | `SHOP_PRICE`, `SHOP_CURRENCY` | The product's price and currency. Default `12.5` `USD`. The price in the form of `amt` (`12.5`, not `12.50`), at least the store's minimum amount. The currency must be the store's Default currency |
   | `SHOP_PRODUCT_NAME` | Optional. Default `Sample item` |
   | `HOST`, `PORT`, `DATA_DIR` | Optional. Default `127.0.0.1`, `3000`, this directory (where `orders.json` is written) |

3. Install and start:

   ```sh
   npm install
   npm start
   ```

   When a secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), the shop stops at startup.

4. Before trying a real payment, run the test sender against it (see [`../payment-notifications/`](../payment-notifications/)). **For this local test, do not use the real notification secret**: start the shop with a 64-character hex value made just for testing (for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`) as `CN_NOTIFY_SECRET`, and give the same value to the test sender. Keep the real secrets only in the settings of the production server, and never in the environment where an AI works. Create 3 test orders (`curl -X POST http://localhost:3000/orders`, 3 times), take their order numbers (`id`) from `orders.json`, then:

   ```sh
   node ../payment-notifications/test-sender/cn-test-sender.js http://localhost:3000/cn-notify <order A> <order B> <order C> 12.5 USD
   ```

## Automatic test

```sh
npm install
npm test
```

It starts the shop with made-up values, checks that it stops when a secret is not set correctly, checks the links, the signature check and the return page, runs the test sender (22 lines `OK`) and reads `orders.json` after each notification and at the end (A paid once, only by a settled, never back to unpaid, without the "overpaid" flag, flagged after a settled for another invoiceId / B paid with the "overpaid" flag / C not paid, also after a processing alone). It also checks that no new link is issued after money may have moved (partial, paid after expiry, or only a settled that was not accepted), that a signed body with an empty `eventId` gets 400, and that after an invoice expired or became invalid without payment `/pay` gives a link with the same order number, and an expired of the old invoice that arrives after the new invoice changes nothing. It connects to nothing outside your machine.

## What you would add for a real shop

This sample leaves out what every real shop needs and does differently: a database instead of one file, https, `Secure` on the cookie, sessions, stock, fulfilment that runs after the 2xx answer and can be retried, a screen for a person to see the flags for manual review, removing old `eventId` records (keep them for longer than 60 days), and limits on requests. Keep the rules of the integration kit when you change it, and run the test sender again.

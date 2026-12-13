'use strict';
// ChainNative sample shop: Server-side payment link + Payment notifications (Node.js + Express)
//
// THIS IS A SAMPLE, NOT A PRODUCTION SHOP. It shows the order of work of the Server-side payment link integration kit
// in the smallest form that runs: one product -> create an order -> create a link and send the
// customer to the payment page -> receive notifications and mark the order as paid -> show the
// current state of the order on the Redirect URL page.
// No login, no stock, no admin screens. Orders are kept in one file (orders.json).
//
//   GET  /            product page (a "Buy" button)
//   POST /orders      create an order, remember it in a cookie, then go to /pay
//   GET  /pay         create the payment link for the order in the cookie and redirect to it
//   POST /cn-notify   receive Payment notifications
//   GET  /return      the Redirect URL page: shows the current state of the order (changes nothing)
const fs = require('node:fs');
const path = require('node:path');

// cn-link.js is the kit sample (§4-1). It stops here when CN_LINK_SECRET is not set correctly
const { makeLink } = require('./cn-link');
// cn-amount.js is the kit sample (§4-3): compare amounts without floating point
const { cmpAmount, isOverpaid } = require('./cn-amount');

const crypto = require('node:crypto');
const express = require('express');
const app = express();
app.disable('x-powered-by');

// If the notification secret is not set correctly, stop here at startup
const NOTIFY_SECRET_HEX = process.env.CN_NOTIFY_SECRET ?? '';
if (!/^[0-9a-f]{64}$/.test(NOTIFY_SECRET_HEX)) {
  throw new Error('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
}
const NOTIFY_KEY = Buffer.from(NOTIFY_SECRET_HEX, 'hex');   // 32 bytes

// ---------- Settings (not secret) ----------
const STORE_ID = process.env.CN_STORE_ID ?? '';
if (!STORE_ID) throw new Error('CN_STORE_ID is not set');
if (!process.env.CN_KEY_ID) throw new Error('CN_KEY_ID is not set');
if (!process.env.CN_CHECKOUT_ID) throw new Error('CN_CHECKOUT_ID is not set');
if (!/^https:\/\/[^/?#\s]+$/.test(process.env.CN_PAY_BASE ?? '')) {
  throw new Error('CN_PAY_BASE must be the address of the payment page, https://<host> with no "/" at the end');
}

// The one product. The price is a string in the form of the link's amt (12.5, not 12.50).
// The currency must be the store's Default currency.
const PRODUCT = {
  name: process.env.SHOP_PRODUCT_NAME || 'Sample item',
  price: process.env.SHOP_PRICE || '12.5',
  currency: process.env.SHOP_CURRENCY || 'USD',
};
if (!/^(0|[1-9][0-9]{0,9})(\.[0-9]{0,7}[1-9])?$/.test(PRODUCT.price) || !/[1-9]/.test(PRODUCT.price)) {
  throw new Error('SHOP_PRICE must be a positive amount in the form of amt (for example 12.5 or 1500)');
}
if (!/^[A-Z]{3,5}$/.test(PRODUCT.currency)) throw new Error('SHOP_CURRENCY must be 3 to 5 capital letters');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);
const DATA_FILE = path.join(process.env.DATA_DIR || __dirname, 'orders.json');
const COOKIE = 'shop_order';

// ---------- orders.json (one file: orders, received eventIds, notifications for unknown orders) ----------
// Every handler reads, changes and writes the file synchronously, so two requests never mix.
// Writing goes to another name first and then replaces the file, so a crash never leaves half a file.
function load() {
  if (!fs.existsSync(DATA_FILE)) return { orders: [], eventIds: [], unmatched: [] };
  const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));   // a broken file stops the request (never overwritten silently)
  if (!db || !Array.isArray(db.orders) || !Array.isArray(db.eventIds) || !Array.isArray(db.unmatched)) {
    throw new Error(`${DATA_FILE} is not in the expected form`);
  }
  // invoices: keep invoiceIds as plain keys, even names like "constructor" or "__proto__"
  for (const o of db.orders) o.invoices = Object.assign(Object.create(null), o.invoices);
  return db;
}
function save(db) {
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2) + '\n');
  fs.renameSync(tmp, DATA_FILE);
}
load();   // stop at startup if the file is broken

// ---------- Small helpers ----------
const now = () => new Date().toISOString();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function page(res, status, title, html) {
  res.status(status).set('Cache-Control', 'no-store').type('html')
    .send(`<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>${esc(title)}</title>\n<h1>${esc(title)}</h1>\n${html}\n</html>\n`);
}
function orderFromCookie(req, db) {
  for (const part of (req.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) {
      let id;
      try { id = decodeURIComponent(part.slice(i + 1).trim()); } catch (e) { return null; }   // a broken cookie = no order
      return db.orders.find((o) => o.id === id) ?? null;
    }
  }
  return null;
}
function addReview(order, reason, ev) {
  order.review.push({ reason, eventId: ev.eventId, type: ev.type, invoiceId: ev.invoiceId,
    amount: ev.amount, currency: ev.currency, paidAmount: ev.paidAmount, at: now() });
}
// Money may have moved (partial, paidLate, or a settled that was not accepted): set a flag that is never cleared.
// While the flag is set, no new link is issued automatically; a person decides (kit §2-1).
// The flag is decided by what arrived, not by the current invoice state (a later notification can change that state).
function setMoneyMoved(order) { order.moneyMoved = true; }

// ---------- GET / : the product page ----------
app.get('/', (req, res) => {
  page(res, 200, 'Sample shop', `<p>This is a sample shop for testing ChainNative payments. Nothing here is for sale.</p>
<p>${esc(PRODUCT.name)}: ${esc(PRODUCT.price)} ${esc(PRODUCT.currency)}</p>
<form method="post" action="/orders"><button type="submit">Buy</button></form>`);
});

// ---------- POST /orders : create an order ----------
app.post('/orders', (req, res) => {
  const db = load();
  let id;
  do { id = 'O-' + crypto.randomBytes(6).toString('hex'); } while (db.orders.some((o) => o.id === id));
  db.orders.push({
    id,
    product: PRODUCT.name,
    amount: PRODUCT.price,        // exactly the string put in the link's amt (compared as text later)
                                  // the order number in the link (ord) is always the order id, also after an invoice expired
    currency: PRODUCT.currency,
    createdAt: now(),
    paid: false, paidAt: null, paidInvoiceId: null, paidEventId: null,
    overpaid: false,
    moneyMoved: false,            // never cleared once set (kit §2-1)
    fulfillCount: 0, fulfilledAt: null,
    invoices: Object.create(null), // invoice state per invoiceId (kit §2-3 step 5)
    review: [],                   // flags for manual review
  });
  save(db);
  console.log(`[orders] created ${id} ${PRODUCT.price} ${PRODUCT.currency}`);
  // The Redirect URL is the same for every order, and the order number is not added on return,
  // so the shop remembers the order in a cookie (kit §2-1). Add "Secure" when the shop runs on https.
  res.set('Set-Cookie', `${COOKIE}=${encodeURIComponent(id)}; Path=/; Max-Age=86400; HttpOnly; SameSite=Lax`);
  res.redirect(303, '/pay');
});

// ---------- GET /pay : create the link and send the customer to the payment page ----------
app.get('/pay', (req, res) => {
  const db = load();
  const order = orderFromCookie(req, db);
  if (!order) return page(res, 404, 'Order not found', '<p>We could not find your order. <a href="/">Back to the shop</a></p>');
  if (order.paid) return res.redirect(303, '/return');

  // After a partial payment or a payment after expiry (or a settled that was not accepted),
  // do not issue a new link automatically. A person decides (kit §2-1)
  if (order.moneyMoved) {
    return page(res, 409, 'Please contact the shop', '<p>A payment for this order needs to be checked by the shop. Please contact the shop.</p>');
  }
  // The same order always uses the same ord and the same amt. exp and n are new every time (makeLink does that).
  // After the invoice expired or became invalid without payment, the order number stays the same:
  // when the customer presses Pay Now, ChainNative creates a new invoice for it (kit §2-1)
  res.set('Cache-Control', 'no-store');
  return res.redirect(302, makeLink(order.id, order.amount, order.currency));
});

// ---------- POST /cn-notify : receive Payment notifications (kit §2-2, §2-3) ----------
// Strength of an invoice state (kit §2-3 step 5)
const RANK = new Map([
  ['receive.invoice.created', 1],
  ['receive.invoice.processing', 2],
  ['receive.invoice.expired', 3],
  ['receive.invoice.partial', 3],
  ['receive.invoice.paidLate', 3],
  ['receive.invoice.invalid', 3],
  ['receive.invoice.settled', 4],
]);
const AMOUNT_TEXT = /^[0-9]+(\.[0-9]{1,8})?$/;   // digits and a decimal point only, up to 8 decimal places

// Ship or grant the goods. Runs only once per order, whatever arrives later.
// (In a real shop, heavy work goes after the 2xx answer; see kit §2-2 "Responses and resends")
function fulfill(order) {
  if (order.fulfillCount > 0) return;
  order.fulfillCount += 1;
  order.fulfilledAt = now();
  console.log(`[fulfill] ${order.id}`);
}

// Kit §2-3 steps 3 to 6. Everything is written to orders.json once, at the end
// (if anything fails, nothing is written, 5xx is returned and the notification is resent)
function handleEvent(ev) {
  const db = load();
  // 3. Process the same notification only once
  if (db.eventIds.includes(ev.eventId)) return 'duplicate eventId, skipped';
  db.eventIds.push(ev.eventId);   // (a real shop would keep these in a table with a unique key, and drop only ones older than 60 days)

  // A type that is not in the list: return 2xx and do nothing
  if (!RANK.has(ev.type)) { save(db); return `unknown type ${ev.type}, nothing done`; }

  // 4. Find the order by merchantOrderId. Not found: keep the notification for a person
  const order = db.orders.find((o) => o.id === ev.merchantOrderId);
  if (!order) {
    db.unmatched.push({ at: now(), notification: ev });
    save(db);
    return 'order not found, kept for a person';
  }

  // 5. Keep the invoice state per invoiceId: overwrite only when stronger, or equally strong and newer
  const rank = RANK.get(ev.type);
  if (typeof ev.invoiceId === 'string' && ev.invoiceId !== '') {
    const occurredAt = Number.isSafeInteger(ev.occurredAt) ? ev.occurredAt : 0;
    const was = Object.hasOwn(order.invoices, ev.invoiceId) ? order.invoices[ev.invoiceId] : undefined;
    if (!was || rank > was.rank || (rank === was.rank && occurredAt > was.occurredAt)) {
      order.invoices[ev.invoiceId] = { type: ev.type, rank, occurredAt,
        amount: ev.amount, currency: ev.currency, paidAmount: ev.paidAmount, eventId: ev.eventId };
    }
  } else {
    addReview(order, 'notification without invoiceId', ev);
  }

  let result = `recorded ${ev.type}`;
  if (ev.type === 'receive.invoice.settled') {
    if (order.paid) {
      // Already paid: never ship twice. A settled for another invoice may mean the customer paid twice
      if (ev.invoiceId !== order.paidInvoiceId) addReview(order, 'another invoice was settled for an order that is already paid', ev);
      result = 'already paid, nothing shipped again';
    } else {
      // 6. Mark as paid only when all 3 pass
      const problems = [];
      if (ev.amount !== order.amount) problems.push('amount is not the same text as the amt in the link');
      if (ev.currency !== order.currency) problems.push('currency is not the same text as the order currency');
      if (typeof ev.paidAmount !== 'string' || !AMOUNT_TEXT.test(ev.paidAmount)) problems.push('paidAmount cannot be read');
      else if (problems.length === 0 && cmpAmount(ev.paidAmount, ev.amount) < 0) problems.push('paidAmount is less than amount');
      if (problems.length > 0) {
        addReview(order, `settled, but not marked as paid: ${problems.join('; ')}`, ev);
        setMoneyMoved(order);
        result = `NOT paid (${problems.join('; ')})`;
      } else {
        order.paid = true;
        order.paidAt = now();
        order.paidInvoiceId = ev.invoiceId;
        order.paidEventId = ev.eventId;
        // "Overpaid" only when more than 1% over (paidAmount x 100 > amount x 101)
        if (isOverpaid(ev.paidAmount, ev.amount)) {
          order.overpaid = true;
          addReview(order, 'overpaid (more than 1% over)', ev);
        }
        fulfill(order);
        result = order.overpaid ? 'PAID, overpaid flag set' : 'PAID';
      }
    }
  } else if (ev.type === 'receive.invoice.partial') {
    addReview(order, 'partially paid, then expired', ev);
    setMoneyMoved(order);
  } else if (ev.type === 'receive.invoice.paidLate') {
    addReview(order, 'paid after expiry', ev);
    setMoneyMoved(order);
  }
  // created, processing, expired, invalid: only the invoice state above changes (never back to unpaid).
  // An expired of an old invoice that arrives after a new invoice for the same order number does not cancel the order
  save(db);
  return `${order.id}: ${result}`;
}

// Receive the body as raw bytes, whatever the Content-Type value is
app.post('/cn-notify', express.raw({ type: () => true }), (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const want = Buffer.from('sha256=' + crypto.createHmac('sha256', NOTIFY_KEY).update(body).digest('hex'), 'utf8');
  const got = Buffer.from(req.get('ChainNative-Sig') || '', 'utf8');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.sendStatus(401);
  let ev;
  try { ev = JSON.parse(body.toString('utf8')); } catch (e) { return res.sendStatus(400); }
  if (!ev || typeof ev.eventId !== 'string' || ev.eventId === '') return res.sendStatus(400);   // the signature matches but the body cannot be read
  // (the sample shop also refuses a body that is not an object; change nothing)
  if (typeof ev !== 'object' || Array.isArray(ev)) return res.sendStatus(400);
  // 2. Another store's notification: return 2xx and do not process it
  if (ev.storeId !== STORE_ID) {
    console.log(`[cn-notify] 200: another storeId, not processed (eventId ${ev.eventId})`);
    return res.sendStatus(200);
  }
  let result;
  try {
    result = handleEvent(ev);
  } catch (e) {
    console.error(`[cn-notify] 500: processing failed (eventId ${ev.eventId}): ${e.message}`);
    return res.sendStatus(500);   // not 2xx = ChainNative sends it again
  }
  console.log(`[cn-notify] 200: ${ev.type} ${ev.merchantOrderId} -> ${result}`);
  return res.sendStatus(200);     // 7.
});

// ---------- GET /return : the Redirect URL page ----------
// Returning here is NOT proof of payment. Only show the current state; change nothing and deliver nothing.
// The order is found by the cookie. Anything added to this address (such as an order number) is not used.
app.get('/return', (req, res) => {
  const order = orderFromCookie(req, load());
  if (!order) return page(res, 200, 'Thank you', '<p>If you have paid, the shop will confirm your payment when it receives it.</p>');
  const what = `order ${esc(order.id)} (${esc(order.amount)} ${esc(order.currency)})`;
  if (order.paid) return page(res, 200, 'Payment confirmed', `<p>Your payment for ${what} has been confirmed.</p><p class="state">state: paid</p>`);
  if (order.moneyMoved) {
    return page(res, 200, 'Please contact the shop', `<p>A payment for ${what} needs to be checked by the shop.</p><p class="state">state: not paid</p>`);
  }
  return page(res, 200, 'Thank you', `<p>We have not confirmed the payment for ${what} yet. `
    + 'Confirmation can take some time after you pay. Please reload this page later.</p>'
    + '<p class="state">state: not paid</p><p><a href="/pay">Go to the payment page</a></p>');
});

// Errors: answer with the code only (no details on the page)
app.use((err, req, res, next) => {
  console.error(`[server] ${err.message}`);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (res.headersSent) return next(err);
  return res.sendStatus(status);
});

app.listen(PORT, HOST, (err) => {
  if (err) throw err;
  console.log(`[server] sample shop on http://${HOST}:${PORT} (orders: ${DATA_FILE})`);
});

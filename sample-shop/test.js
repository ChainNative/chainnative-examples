'use strict';
// Automatic test of the sample shop (npm test). Uses only made-up values; connects to nothing outside this machine.
//   1. The shop stops at startup when a secret is not set correctly
//   2. The test sender of the kit (../payment-notifications/test-sender/cn-test-sender.js): all 22 lines OK.
//      The sender goes through a small relay in this test, which reads orders.json after every notification,
//      so the state is checked line by line, not only at the end:
//      A not paid at processing, paid by a settled and never back to unpaid, flagged after another invoiceId /
//      B paid + overpaid flag / C never paid (also after a processing alone)
//   3. A notification without a signature gets 401; a signed body that cannot be read (not JSON, no eventId,
//      an empty eventId) gets 400
//   4. Opening the Redirect URL page directly leaves the order unpaid
//   5. Links: the same order gives the same ord and amt, a new n, and a correct signature
//   6. After money may have moved (partial, paidLate, or only a settled that was not accepted), no new link is issued,
//      even if a later notification changes the invoice state or the notification has no invoiceId
//   8. After an invoice expired or became invalid without payment, /pay gives a link with the same order number;
//      an expired of the old invoice that arrives after the new invoice changes nothing
//   7. A broken cookie and invoiceIds such as "constructor" or "__proto__" are handled
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const SENDER = path.join(__dirname, '..', 'payment-notifications', 'test-sender', 'cn-test-sender.js');
const ENV = {
  CN_LINK_SECRET: 'b'.repeat(64),       // made up
  CN_NOTIFY_SECRET: 'c'.repeat(64),     // made up
  CN_STORE_ID: 'ExampleStore1234',
  CN_KEY_ID: 'kid12345',
  CN_CHECKOUT_ID: 'clx0abcdefghijklmnopqrst',
  CN_PAY_BASE: 'https://checkout.example.com',
  SHOP_PRICE: '12.5',
  SHOP_CURRENCY: 'USD',
};

let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed += 1;
  console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${detail ? ` (${detail})` : ''}`);
}

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

// Start the shop; resolve when it listens, or when it exits
function startShop(env, dataDir) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
      env: { PATH: process.env.PATH, ...env, DATA_DIR: dataDir, HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    const timer = setTimeout(() => resolve({ child, listening: false, exited: false, out }), 10000);
    child.stdout.on('data', (d) => { out += d; if (out.includes('sample shop on')) { clearTimeout(timer); resolve({ child, listening: true, exited: false, out }); } });
    child.stderr.on('data', (d) => { out += d; });
    child.on('exit', (code) => { clearTimeout(timer); resolve({ child, listening: false, exited: true, code, out }); });
  });
}

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cn-sample-shop-'));
  const ordersFile = path.join(dataDir, 'orders.json');
  const readOrders = () => JSON.parse(fs.readFileSync(ordersFile, 'utf8')).orders;

  // ---- 1. Stops at startup when a secret is not set correctly ----
  for (const [name, value] of [
    ['CN_LINK_SECRET', ''], ['CN_NOTIFY_SECRET', ''],
    ['CN_LINK_SECRET', `"${'b'.repeat(64)}"`], ['CN_NOTIFY_SECRET', ` ${'c'.repeat(64)}`], ['CN_NOTIFY_SECRET', 'c'.repeat(63)],
  ]) {
    const port = await freePort();
    const r = await startShop({ ...ENV, [name]: value, PORT: String(port) }, dataDir);
    if (!r.exited) r.child.kill();
    const shown = value === '' ? 'empty' : value.length === 63 ? '63 characters' : value.startsWith('"') ? 'quoted' : 'leading space';
    check(`startup stops when ${name} is ${shown}`, r.exited && r.code !== 0 && !r.listening && r.out.includes(name));
  }

  // ---- Start the shop with correct (made-up) values ----
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const shop = await startShop({ ...ENV, PORT: String(port) }, dataDir);
  check('shop starts with all settings correct', shop.listening, shop.listening ? '' : shop.out.trim());
  if (!shop.listening) { if (!shop.exited) shop.child.kill(); return; }

  // Sign a body with the (made-up) notification secret and post it to the shop
  const postSigned = async (body) => {
    const sig = 'sha256=' + crypto.createHmac('sha256', Buffer.from(ENV.CN_NOTIFY_SECRET, 'hex')).update(body).digest('hex');
    return (await fetch(`${base}/cn-notify`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'ChainNative-Sig': sig }, body })).status;
  };
  let evNo = 0;
  const sendEvent = (fields) => postSigned(Buffer.from(JSON.stringify({ eventId: `cnre_test${++evNo}`, deliveredAt: 1,
    storeId: ENV.CN_STORE_ID, amount: ENV.SHOP_PRICE, currency: ENV.SHOP_CURRENCY, ...fields }), 'utf8'));

  try {
    const newOrder = async () => {
      const res = await fetch(`${base}/orders`, { method: 'POST', redirect: 'manual' });
      const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
      return { status: res.status, location: res.headers.get('location'), cookie, id: decodeURIComponent(cookie.split('=')[1] || '') };
    };

    // ---- 5. Links ----
    const d = await newOrder();
    check('POST /orders answers 303 to /pay and sets the order cookie', d.status === 303 && d.location === '/pay' && /^O-[0-9a-f]{12}$/.test(d.id));
    const link = async (cookie) => (await fetch(`${base}/pay`, { headers: { Cookie: cookie }, redirect: 'manual' })).headers.get('location') || '';
    const l1 = new URL(await link(d.cookie));
    const l2 = new URL(await link(d.cookie));
    const q1 = l1.searchParams, q2 = l2.searchParams;
    check('link starts with CN_PAY_BASE/pay/<Checkout ID>', `${l1.origin}${l1.pathname}` === `${ENV.CN_PAY_BASE}/pay/${ENV.CN_CHECKOUT_ID}`);
    check('link has the 8 fields in order', [...q1.keys()].join(',') === 'v,kid,ord,amt,cur,exp,n,sig');
    check('link ord/amt/cur are the order values', q1.get('ord') === d.id && q1.get('amt') === '12.5' && q1.get('cur') === 'USD');
    const exp = Number(q1.get('exp')), t = Math.floor(Date.now() / 1000);
    check('link exp is within 60 minutes from now', exp > t && exp <= t + 3600);
    const signed = ['CN-RECEIVE-v1', ENV.CN_STORE_ID, ENV.CN_KEY_ID, ENV.CN_CHECKOUT_ID, q1.get('ord'), q1.get('amt'), q1.get('cur'), q1.get('exp'), q1.get('n')].join('\n');
    check('link sig is correct', q1.get('sig') === crypto.createHmac('sha256', Buffer.from(ENV.CN_LINK_SECRET, 'hex')).update(signed, 'utf8').digest('hex'));
    check('the same order twice: same ord and amt, new n', q2.get('ord') === q1.get('ord') && q2.get('amt') === q1.get('amt') && q2.get('n') !== q1.get('n') && /^[A-Za-z0-9_-]{22,43}$/.test(q2.get('n')));

    // ---- 4. Redirect URL page opened directly ----
    const r1 = await fetch(`${base}/return`, { headers: { Cookie: d.cookie } });
    const r2 = await fetch(`${base}/return?order=${encodeURIComponent(d.id)}&ord=${encodeURIComponent(d.id)}`, { headers: { Cookie: d.cookie } });
    const body1 = await r1.text(), body2 = await r2.text();
    const dAfter = readOrders().find((o) => o.id === d.id);
    check('Redirect URL page opened directly: shows "not paid", order stays unpaid',
      r1.status === 200 && r2.status === 200 && body1.includes('state: not paid') && body2.includes('state: not paid')
      && dAfter.paid === false && dAfter.fulfillCount === 0);

    // ---- 3. Signature and unreadable body ----
    const s1 = await fetch(`${base}/cn-notify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"eventId":"cnre_x"}' });
    check('POST /cn-notify without a signature gets 401', s1.status === 401, `HTTP ${s1.status}`);
    const junk = Buffer.from('this is not JSON', 'utf8');
    const junkSig = 'sha256=' + crypto.createHmac('sha256', Buffer.from(ENV.CN_NOTIFY_SECRET, 'hex')).update(junk).digest('hex');
    const s2 = await fetch(`${base}/cn-notify`, { method: 'POST', headers: { 'ChainNative-Sig': junkSig }, body: junk });
    check('signed body that is not JSON gets 400 (no crash)', s2.status === 400, `HTTP ${s2.status}`);
    for (const [name, text] of [['without eventId', '{"type":"receive.invoice.settled"}'], ['null', 'null'], ['an array', '[]'], ['a number eventId', '{"eventId":5}'], ['an empty eventId', '{"eventId":""}']]) {
      const st = await postSigned(Buffer.from(text, 'utf8'));
      check(`signed body ${name} gets 400`, st === 400, `HTTP ${st}`);
    }

    // ---- 2. The test sender ----
    const a = await newOrder(), b = await newOrder(), c = await newOrder();
    // A relay between the sender and the shop: passes each notification on unchanged, then reads orders.json
    const sent = [];   // { ev, status, orders } for every notification, in the order sent
    const relay = http.createServer((req, res) => {
      const chunks = [];
      req.on('data', (x) => chunks.push(x));
      req.on('end', async () => {
        const body = Buffer.concat(chunks);
        const headers = {};
        for (const h of ['content-type', 'chainnative-sig']) if (req.headers[h] !== undefined) headers[h] = req.headers[h];
        let status = 0;
        try { status = (await fetch(`${base}/cn-notify`, { method: 'POST', headers, body, redirect: 'manual' })).status; } catch (e) { status = 502; }
        let ev = null;
        try { ev = JSON.parse(body.toString('utf8')); } catch (e) { ev = null; }
        sent.push({ ev, status, orders: readOrders() });
        res.writeHead(status).end();
      });
    });
    await new Promise((resolve) => relay.listen(0, '127.0.0.1', resolve));
    const relayUrl = `http://127.0.0.1:${relay.address().port}/cn-notify`;
    const sender = await new Promise((resolve) => {
      const child = spawn(process.execPath, [SENDER, relayUrl, a.id, b.id, c.id, ENV.SHOP_PRICE, ENV.SHOP_CURRENCY], {
        env: { PATH: process.env.PATH, CN_NOTIFY_SECRET: ENV.CN_NOTIFY_SECRET, CN_STORE_ID: ENV.CN_STORE_ID },
      });
      let out = '';
      child.stdout.on('data', (x) => { out += x; });
      child.stderr.on('data', (x) => { out += x; });
      child.on('exit', (code) => resolve({ code, out }));
    });
    const lines = sender.out.split('\n');
    const okLines = lines.filter((l) => l.startsWith('OK ')).length;
    const ngLines = lines.filter((l) => l.startsWith('NG ')).length;
    console.log(sender.out.split('\n').filter((l) => /^(OK|NG) /.test(l)).map((l) => `      sender: ${l}`).join('\n'));
    relay.close();
    check('test sender: 22 lines OK, exit code 0', sender.code === 0 && okLines === 22 && ngLines === 0, `${okLines} OK, ${ngLines} NG, exit ${sender.code}`);

    // The state after each notification (read by the relay)
    const accepted = sent.filter((x) => x.status >= 200 && x.status < 300 && x.ev && x.ev.storeId === ENV.CN_STORE_ID);
    const stateOf = (x, id) => x.orders.find((o) => o.id === id);
    const forOrder = (id, type) => accepted.filter((x) => x.ev.merchantOrderId === id && x.ev.type === type);
    const aProcessing = forOrder(a.id, 'receive.invoice.processing');
    check('order A: not paid right after processing (only a settled marks it paid)',
      aProcessing.length >= 1 && stateOf(aProcessing[0], a.id).paid === false);
    const firstPaid = accepted.findIndex((x) => stateOf(x, a.id).paid);
    check('order A: once paid, paid after every later notification (an older processing never sets it back)',
      firstPaid >= 0 && accepted.slice(firstPaid).every((x) => stateOf(x, a.id).paid === true)
      && accepted.slice(firstPaid).filter((x) => x.ev.merchantOrderId === a.id && x.ev.type === 'receive.invoice.processing').length === 2);
    const cProcessing = forOrder(c.id, 'receive.invoice.processing');
    check('order C: not paid after a processing alone (line 1-9)',
      cProcessing.length === 1 && stateOf(cProcessing[0], c.id).paid === false && accepted.every((x) => stateOf(x, c.id).paid === false));

    const orders = readOrders();
    const A = orders.find((o) => o.id === a.id), B = orders.find((o) => o.id === b.id), C = orders.find((o) => o.id === c.id);
    const typeOf = (eventId) => (sent.find((x) => x.ev && x.ev.eventId === eventId) ?? { ev: {} }).ev.type;
    check('orders A and B: the notification that marked them paid was a settled',
      typeOf(A.paidEventId) === 'receive.invoice.settled' && typeOf(B.paidEventId) === 'receive.invoice.settled');
    check('order A: the paid invoice is still settled at the end (a weaker state never overwrites it)',
      A.invoices[A.paidInvoiceId] && A.invoices[A.paidInvoiceId].type === 'receive.invoice.settled');
    const aOther = accepted.filter((x) => x.ev.merchantOrderId === a.id && x.ev.type === 'receive.invoice.settled' && x.ev.invoiceId !== A.paidInvoiceId);
    check('order A: a settled for another invoiceId (line 9) sets a flag for manual review, ships nothing again',
      aOther.length === 1 && stateOf(aOther[0], a.id).review.some((r) => r.reason.startsWith('another invoice was settled'))
      && stateOf(aOther[0], a.id).fulfillCount === 1);
    check('order A: paid, shipped once, no overpaid flag', A.paid === true && A.fulfillCount === 1 && A.overpaid === false
      && !A.review.some((r) => r.reason.startsWith('overpaid')));
    check('order B: paid, shipped once, overpaid flag', B.paid === true && B.fulfillCount === 1 && B.overpaid === true
      && B.review.some((r) => r.reason.startsWith('overpaid')));
    check('order A: paid at the end (also after line 10, the older processing sent last)', A.paid === true);
    check('order C: not paid, nothing shipped', C.paid === false && C.fulfillCount === 0 && C.overpaid === false);
    check('order C: settled with wrong amount / currency / too little paid got a flag for manual review',
      C.review.filter((r) => r.reason.startsWith('settled, but not marked as paid')).length === 3);
    check('order C: partial and paidLate got a flag for manual review, and the "money may have moved" flag',
      C.review.some((r) => r.type === 'receive.invoice.partial') && C.review.some((r) => r.type === 'receive.invoice.paidLate')
      && C.moneyMoved === true);
    const cPay = await fetch(`${base}/pay`, { headers: { Cookie: c.cookie }, redirect: 'manual' });
    check('order C: no new link is issued automatically after partial / paidLate', cPay.status === 409 && !cPay.headers.get('location'));

    // ---- 2 (again). Same eventId resent after the run: still processed once ----
    const before = fs.readFileSync(ordersFile, 'utf8');
    const rerun = spawnSync(process.execPath, ['-e', `
      const crypto = require('node:crypto');
      const body = Buffer.from(JSON.stringify({ eventId: ${JSON.stringify(A.paidEventId)}, type: 'receive.invoice.settled', deliveredAt: 1, occurredAt: 1,
        storeId: ${JSON.stringify(ENV.CN_STORE_ID)}, merchantOrderId: ${JSON.stringify(A.id)}, invoiceId: 'OTHER', status: 'Settled',
        amount: '12.5', currency: 'USD', paidAmount: '12.5' }));
      const sig = 'sha256=' + crypto.createHmac('sha256', Buffer.from(${JSON.stringify(ENV.CN_NOTIFY_SECRET)}, 'hex')).update(body).digest('hex');
      fetch(${JSON.stringify(`${base}/cn-notify`)}, { method: 'POST', headers: { 'ChainNative-Sig': sig }, body }).then((r) => console.log(r.status));
    `], { encoding: 'utf8' });
    check('a resent eventId gets 2xx and changes nothing', rerun.stdout.trim() === '200' && fs.readFileSync(ordersFile, 'utf8') === before);

    // ---- 6. After money may have moved, no new link, whatever the invoice state is now ----
    const t0 = Math.floor(Date.now() / 1000) - 300;
    const noNewLink = async (order) => {
      const r = await fetch(`${base}/pay`, { headers: { Cookie: order.cookie }, redirect: 'manual' });
      const back = await (await fetch(`${base}/return`, { headers: { Cookie: order.cookie } })).text();
      const o = readOrders().find((x) => x.id === order.id);
      return r.status === 409 && !r.headers.get('location') && o.paid === false && o.moneyMoved === true
        && back.includes('Please contact the shop');
    };
    const e1 = await newOrder();   // expired, then paidLate in the same second, same invoiceId (the state stays expired)
    await sendEvent({ type: 'receive.invoice.expired', occurredAt: t0, merchantOrderId: e1.id, invoiceId: 'INV-E1', status: 'Expired', paidAmount: '0' });
    await sendEvent({ type: 'receive.invoice.paidLate', occurredAt: t0, merchantOrderId: e1.id, invoiceId: 'INV-E1', status: 'Expired', paidAmount: ENV.SHOP_PRICE });
    check('expired then paidLate in the same second: no new link', await noNewLink(e1));
    const e2 = await newOrder();   // partial, then a newer invalid for the same invoiceId (the state becomes invalid)
    await sendEvent({ type: 'receive.invoice.partial', occurredAt: t0, merchantOrderId: e2.id, invoiceId: 'INV-E2', status: 'Expired', paidAmount: '1' });
    await sendEvent({ type: 'receive.invoice.invalid', occurredAt: t0 + 10, merchantOrderId: e2.id, invoiceId: 'INV-E2', status: 'Invalid', paidAmount: '1' });
    check('partial then a newer invalid: no new link', await noNewLink(e2));
    const e3 = await newOrder();   // paidLate with no invoiceId
    await sendEvent({ type: 'receive.invoice.paidLate', occurredAt: t0, merchantOrderId: e3.id, status: 'Expired', paidAmount: ENV.SHOP_PRICE });
    check('paidLate with no invoiceId: no new link', await noNewLink(e3));
    const e6 = await newOrder();   // only a settled that was not accepted (paid less than amount): nothing else arrived before
    await sendEvent({ type: 'receive.invoice.settled', occurredAt: t0, merchantOrderId: e6.id, invoiceId: 'INV-E6', status: 'Settled', paidAmount: '1.25' });
    check('only a settled that was not accepted (paid less): not paid, flagged, no new link',
      await noNewLink(e6) && readOrders().find((x) => x.id === e6.id).review.some((r) => r.reason.startsWith('settled, but not marked as paid')));

    // ---- 8. After an invoice ended without payment: the same order number again ----
    const ordOf = async (order) => {
      const r = await fetch(`${base}/pay`, { headers: { Cookie: order.cookie }, redirect: 'manual' });
      return r.status === 302 ? new URL(r.headers.get('location') || '').searchParams.get('ord') : `HTTP ${r.status}`;
    };
    const plain = (id) => { const o = readOrders().find((x) => x.id === id); return o.paid === false && o.moneyMoved === false && o.review.length === 0; };
    const e7 = await newOrder();
    await sendEvent({ type: 'receive.invoice.created', occurredAt: t0, merchantOrderId: e7.id, invoiceId: 'INV-E7-1', status: 'New', paidAmount: '0' });
    await sendEvent({ type: 'receive.invoice.expired', occurredAt: t0 + 900, merchantOrderId: e7.id, invoiceId: 'INV-E7-1', status: 'Expired', paidAmount: '0' });
    const e7ord = await ordOf(e7);
    check('after expired (no payment): /pay gives a link with the same order number', e7ord === e7.id && plain(e7.id), String(e7ord));
    // The customer pressed Pay Now again: a new invoice for the same order number. Then the old expired is resent late
    await sendEvent({ type: 'receive.invoice.created', occurredAt: t0 + 1000, merchantOrderId: e7.id, invoiceId: 'INV-E7-2', status: 'New', paidAmount: '0' });
    await sendEvent({ type: 'receive.invoice.expired', occurredAt: t0 + 900, merchantOrderId: e7.id, invoiceId: 'INV-E7-1', status: 'Expired', paidAmount: '0' });
    const o7 = readOrders().find((x) => x.id === e7.id);
    check('the expired of the old invoice after the new invoice: the order does not change',
      plain(e7.id) && o7.invoices['INV-E7-2'].type === 'receive.invoice.created' && (await ordOf(e7)) === e7.id);
    await sendEvent({ type: 'receive.invoice.settled', occurredAt: t0 + 1100, merchantOrderId: e7.id, invoiceId: 'INV-E7-2', status: 'Settled', paidAmount: ENV.SHOP_PRICE });
    await sendEvent({ type: 'receive.invoice.expired', occurredAt: t0 + 900, merchantOrderId: e7.id, invoiceId: 'INV-E7-1', status: 'Expired', paidAmount: '0' });
    const p7 = readOrders().find((x) => x.id === e7.id);
    check('the new invoice settled: paid once; a late expired of the old invoice keeps it paid',
      p7.paid === true && p7.paidInvoiceId === 'INV-E7-2' && p7.fulfillCount === 1 && p7.moneyMoved === false);
    const e8 = await newOrder();
    await sendEvent({ type: 'receive.invoice.invalid', occurredAt: t0, merchantOrderId: e8.id, invoiceId: 'INV-E8', status: 'Invalid', paidAmount: '0' });
    const e8ord = await ordOf(e8);
    check('after invalid (no payment): /pay gives a link with the same order number', e8ord === e8.id && plain(e8.id), String(e8ord));

    // ---- 7. Unusual invoiceIds and a broken cookie ----
    const e4 = await newOrder();
    await sendEvent({ type: 'receive.invoice.created', occurredAt: t0, merchantOrderId: e4.id, invoiceId: 'constructor', status: 'New', paidAmount: '0' });
    await sendEvent({ type: 'receive.invoice.expired', occurredAt: t0 + 10, merchantOrderId: e4.id, invoiceId: '__proto__', status: 'Expired', paidAmount: '0' });
    const o4 = readOrders().find((x) => x.id === e4.id);
    check('invoiceIds "constructor" and "__proto__" are kept as invoice states',
      Object.keys(o4.invoices).sort().join(',') === '__proto__,constructor'
      && o4.invoices.constructor.type === 'receive.invoice.created');
    const bad = await fetch(`${base}/pay`, { headers: { Cookie: 'shop_order=%E0%A4%A' }, redirect: 'manual' });
    const badBack = await fetch(`${base}/return`, { headers: { Cookie: 'shop_order=%E0%A4%A' } });
    check('a broken cookie is "no order", not 500', bad.status === 404 && badBack.status === 200, `HTTP ${bad.status} / ${badBack.status}`);
  } finally {
    shop.child.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

main().then(() => {
  console.log(failed === 0 ? 'sample shop test: all OK' : `sample shop test: ${failed} NG`);
  process.exit(failed === 0 ? 0 : 1);
}, (e) => { console.error(e); process.exit(1); });

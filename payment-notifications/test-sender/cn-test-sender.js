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

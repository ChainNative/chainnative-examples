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

// ---- Below this line: added for the sample shop (the lines above are the kit sample, unchanged) ----
module.exports = { makeLink };

// Check make-link.js with the test vector of the integration kit (§2-1).
// Prints OK and exits 0 when sig is the expected value; prints NG and exits 1 otherwise.
// All values here are made up. Never put a real secret in this file.
const fs = require('node:fs');
const path = require('node:path');

process.env.CN_LINK_SECRET = 'a'.repeat(64);
process.env.CN_STORE_ID = 'ExampleStore1234';
process.env.CN_KEY_ID = 'kid12345';
process.env.CN_CHECKOUT_ID = 'clx0abcdefghijklmnopqrst';
process.env.CN_PAY_BASE = 'https://checkout.chainnative.io';

const EXPECTED = 'b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f';

// make-link.js is the sample exactly as written (it has no module.exports), so load it as a function body
const src = fs.readFileSync(path.join(__dirname, 'make-link.js'), 'utf8');
const makeLink = new Function('require', `${src}\nreturn makeLink;`)(require);

const link = makeLink('ORDER-1', '12.5', 'USD', '1795000000', 'AAAAAAAAAAAAAAAAAAAAAA');
const sig = new URL(link).searchParams.get('sig');
if (sig === EXPECTED) {
  console.log('OK');
  process.exit(0);
}
console.log(`NG sig=${sig} (expected ${EXPECTED})`);
process.exit(1);

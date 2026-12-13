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

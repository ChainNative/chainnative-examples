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

// ---- Below this line: added for the sample shop (the lines above are the kit sample, unchanged) ----
module.exports = { cmpAmount, isOverpaid };

// Check compare-amount.js: amounts in the right form are compared as before, and any other form stops with an error.
// Prints one line per value (OK / NG), and exits 0 when all are OK, 1 otherwise. All values here are made up.
const fs = require('node:fs');
const path = require('node:path');

// compare-amount.js is the sample exactly as written (it has no module.exports), so load it as a function body
const src = fs.readFileSync(path.join(__dirname, 'compare-amount.js'), 'utf8');
const { cmpAmount, isOverpaid } = new Function(`${src}\nreturn { cmpAmount, isOverpaid };`)();

let failed = 0;
function check(name, ok) { if (!ok) failed += 1; console.log(`${ok ? 'OK' : 'NG'}  ${name}`); }
const stops = (f) => { try { f(); return false; } catch (e) { return true; } };

// Right form: compared as before
check('cmpAmount("12.5", "12.5") = 0', cmpAmount('12.5', '12.5') === 0);
check('cmpAmount("1500", "12.5") = 1', cmpAmount('1500', '12.5') === 1);
check('cmpAmount("0.00000001", "12.5") = -1', cmpAmount('0.00000001', '12.5') === -1);
check('cmpAmount("12.50000000", "12.5") = 0 (8 decimal places)', cmpAmount('12.50000000', '12.5') === 0);
check('isOverpaid("12.626", "12.5") = true (more than 1% over)', isOverpaid('12.626', '12.5') === true);
check('isOverpaid("12.625", "12.5") = false (exactly 1% over)', isOverpaid('12.625', '12.5') === false);

// Any other form: stops with an error, as either argument, in both functions
const BAD = ['12.500000001', '1.250000000', '12.5.1', '0x10', '', 'abc', '1e9', 'Infinity', '１２.５', ' 12.5', '12.5 ', '12.5\n', '-1', '+1', '.5', '5.', '1,500', 12.5, null, undefined];
for (const v of BAD) {
  const shown = typeof v === 'string' ? JSON.stringify(v) : String(v);
  check(`stops: ${shown}`, stops(() => cmpAmount(v, '12.5')) && stops(() => cmpAmount('12.5', v))
    && stops(() => isOverpaid(v, '12.5')) && stops(() => isOverpaid('12.5', v)));
}

console.log(failed === 0 ? 'OK' : `NG (${failed})`);
process.exit(failed === 0 ? 0 : 1);

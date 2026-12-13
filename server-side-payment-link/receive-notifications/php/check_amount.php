<?php
// Check compare_amount.php: amounts in the right form are compared as before, and any other form stops with an error.
// Prints one line per value (OK / NG), and exits 0 when all are OK, 1 otherwise. All values here are made up.
require __DIR__ . '/compare_amount.php';

$failed = 0;
function check(string $name, bool $ok): void {
    global $failed;
    if (!$ok) $failed++;
    echo ($ok ? 'OK' : 'NG') . "  $name\n";
}
function stops(callable $f): bool {
    try { $f(); return false; } catch (Throwable $e) { return true; }
}

// Right form: compared as before
check('cmp_amount("12.5", "12.5") = 0', cmp_amount('12.5', '12.5') === 0);
check('cmp_amount("1500", "12.5") = 1', cmp_amount('1500', '12.5') === 1);
check('cmp_amount("0.00000001", "12.5") = -1', cmp_amount('0.00000001', '12.5') === -1);
check('cmp_amount("12.50000000", "12.5") = 0 (8 decimal places)', cmp_amount('12.50000000', '12.5') === 0);
check('is_overpaid("12.626", "12.5") = true (more than 1% over)', is_overpaid('12.626', '12.5') === true);
check('is_overpaid("12.625", "12.5") = false (exactly 1% over)', is_overpaid('12.625', '12.5') === false);

// Any other form: stops with an error, as either argument, in both functions
$bad = ['12.500000001', '1.250000000', '12.5.1', '0x10', '', 'abc', '1e9', 'Infinity', '１２.５', ' 12.5', '12.5 ', "12.5\n", '-1', '+1', '.5', '5.', '1,500'];
foreach ($bad as $v) {
    check('stops: ' . json_encode($v, JSON_UNESCAPED_UNICODE),
        stops(function () use ($v) { cmp_amount($v, '12.5'); }) && stops(function () use ($v) { cmp_amount('12.5', $v); })
        && stops(function () use ($v) { is_overpaid($v, '12.5'); }) && stops(function () use ($v) { is_overpaid('12.5', $v); }));
}

echo $failed === 0 ? "OK\n" : "NG ($failed)\n";
exit($failed === 0 ? 0 : 1);

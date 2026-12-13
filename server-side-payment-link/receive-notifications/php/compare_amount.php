<?php
// Handle decimal-string amounts without floating point (convert to an integer string with 8 decimal places. No extra packages needed)
// Any other form than digits with up to 8 decimal places (for example 12.5 or 1500) stops here with an error (it is never compared)
function cn_units(string $s): string {
    if (!preg_match('/^[0-9]+(\.[0-9]{1,8})?$/D', $s)) {
        throw new InvalidArgumentException('amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)');
    }
    $p = explode('.', $s, 2);
    return ltrim($p[0] . str_pad($p[1] ?? '', 8, '0'), '0') ?: '0';
}
function cn_times(string $digits, int $k): string {   // integer string × small integer
    $carry = 0; $out = '';
    for ($i = strlen($digits) - 1; $i >= 0; $i--) {
        $v = (int)$digits[$i] * $k + $carry;
        $out = ($v % 10) . $out;
        $carry = intdiv($v, 10);
    }
    return ltrim($carry . $out, '0') ?: '0';
}
function cn_cmp_units(string $a, string $b): int {
    return (strlen($a) <=> strlen($b)) ?: (strcmp($a, $b) <=> 0);
}

// Compare (1 if $a is larger, 0 if equal, -1 if smaller)
function cmp_amount(string $a, string $b): int {
    return cn_cmp_units(cn_units($a), cn_units($b));
}

// Overpaid? (the amount paid is more than 1% over the invoice amount)
function is_overpaid(string $paidAmount, string $amount): bool {
    return cn_cmp_units(cn_times(cn_units($paidAmount), 100), cn_times(cn_units($amount), 101)) > 0;
}
// Example: cmp_amount($ev['paidAmount'], $ev['amount']) >= 0 means enough was paid. is_overpaid(...) means set the "overpaid" flag

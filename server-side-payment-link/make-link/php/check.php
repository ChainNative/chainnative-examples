<?php
// Check make_link.php with the test vector of the integration kit (§2-1).
// Prints OK and exits 0 when sig is the expected value; prints NG and exits 1 otherwise.
// All values here are made up. Never put a real secret in this file.
putenv('CN_LINK_SECRET=' . str_repeat('a', 64));
putenv('CN_STORE_ID=ExampleStore1234');
putenv('CN_KEY_ID=kid12345');
putenv('CN_CHECKOUT_ID=clx0abcdefghijklmnopqrst');
putenv('CN_PAY_BASE=https://checkout.chainnative.io');

const EXPECTED = 'b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f';

require __DIR__ . '/make_link.php';

$link = make_link('ORDER-1', '12.5', 'USD', '1795000000', 'AAAAAAAAAAAAAAAAAAAAAA');
parse_str((string)parse_url($link, PHP_URL_QUERY), $q);
$sig = $q['sig'] ?? '';
if ($sig === EXPECTED) {
    echo "OK\n";
    exit(0);
}
echo "NG sig=$sig (expected " . EXPECTED . ")\n";
exit(1);

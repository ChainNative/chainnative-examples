<?php
function make_link(string $ord, string $amt, string $cur, ?string $exp = null, ?string $n = null): string {
    $secretHex  = getenv('CN_LINK_SECRET');  // secret (64 hex characters)
    $storeId    = getenv('CN_STORE_ID');     // Store Id in Settings › General
    $keyId      = getenv('CN_KEY_ID');       // Key ID
    $checkoutId = getenv('CN_CHECKOUT_ID');  // Checkout ID
    $payBase    = getenv('CN_PAY_BASE');     // for example https://checkout.chainnative.io (production)
    // If the secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), stop here
    if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
        throw new RuntimeException('CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)');
    }
    $key = hex2bin($secretHex);              // 32 bytes
    // If one of the 4 values (Store Id, Key ID, Checkout ID, address of the payment page) is not set or empty, stop here too
    foreach (['CN_STORE_ID' => $storeId, 'CN_KEY_ID' => $keyId, 'CN_CHECKOUT_ID' => $checkoutId, 'CN_PAY_BASE' => $payBase] as $name => $value) {
        if (!is_string($value) || $value === '') throw new RuntimeException("$name is not set");
    }
    $exp = $exp ?? (string)(time() + 15 * 60);                                   // 15 minutes from now (60 minutes at most)
    $n   = $n ?? rtrim(strtr(base64_encode(random_bytes(16)), '+/', '-_'), '='); // 22 characters
    $base = implode("\n", ['CN-RECEIVE-v1', $storeId, $keyId, $checkoutId, $ord, $amt, $cur, $exp, $n]);
    $sig  = hash_hmac('sha256', $base, $key);
    $q = http_build_query(['v' => '1', 'kid' => $keyId, 'ord' => $ord, 'amt' => $amt,
                           'cur' => $cur, 'exp' => $exp, 'n' => $n, 'sig' => $sig]);
    return "$payBase/pay/$checkoutId?$q";
}

// Example: make_link('A-1001', '1500', 'JPY');

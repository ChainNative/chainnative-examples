<?php
// If the notification secret is not set correctly, stop with 500 without computing (do not return 200)
$secretHex = getenv('CN_NOTIFY_SECRET');
if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
    error_log('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
    http_response_code(500);
    exit;
}
$key  = hex2bin($secretHex);                 // 32 bytes
// Read the body up to 100 KB (the same as the Express default); a larger body gets 413
$raw  = file_get_contents('php://input', false, null, 0, 100 * 1024 + 1);
if (!is_string($raw) || strlen($raw) > 100 * 1024) { http_response_code(413); exit; }
$want = 'sha256=' . hash_hmac('sha256', $raw, $key);
$got  = $_SERVER['HTTP_CHAINNATIVE_SIG'] ?? '';
if (!hash_equals($want, $got)) { http_response_code(401); exit; }
$ev = json_decode($raw, true);
if (!is_array($ev) || !is_string($ev['eventId'] ?? null) || $ev['eventId'] === '') { http_response_code(400); exit; }   // the signature matches but the body cannot be read
// Check that $ev['storeId'] is your store and whether $ev['eventId'] was received before, then process
http_response_code(200);

# Create a payment link (Server-side payment link)

[日本語](README.ja.md)

**If you let an AI do the work, give it the Server-side payment link integration kit ([`../../kits/`](../../kits/)). If you write the code by hand, copy this sample.**

The samples create a signed payment link on your own server. They do not call any ChainNative API.

| File | What it is |
|---|---|
| `node/make-link.js` | Node.js 18 or later. No extra packages |
| `php/make_link.php` | PHP 7.3 or later. No extra packages |
| `python/make_link.py` | Python 3.6 or later. No extra packages |
| `node/check.js`, `php/check.php`, `python/check.py` | Run the sample with the test vector and print `OK` |

"X or later" is the lowest version the sample runs on. For actual use, use a version that still receives fixes.

## Settings (environment variables)

| Name | Content | Secret? |
|---|---|---|
| `CN_LINK_SECRET` | Link secret (64 hex characters). Shown only once, when you press **Create secret** on the **Server-side payment links** page | **Secret** |
| `CN_STORE_ID` | Store Id (**Settings** › General) | Not secret |
| `CN_KEY_ID` | Key ID (the **Server-side payment links** page) | Not secret |
| `CN_CHECKOUT_ID` | Checkout ID (the **How to create a payment link** window) | Not secret |
| `CN_PAY_BASE` | Address of the payment page, without `/` at the end. In production `https://checkout.chainnative.io` | Not secret |

Put the secret into your server settings yourself. Do not paste it into email, chat or a conversation with an AI, and do not put it in pages, JavaScript sent to browsers, logs or the repository.
If the secret is not set correctly (not set, empty, quoted, spaces before or after, not 64 characters, not hex), the samples stop without computing.

## Use

```js
makeLink('A-1001', '1500', 'JPY')        // Node.js
```
```php
make_link('A-1001', '1500', 'JPY');      // PHP
```
```python
make_link("A-1001", "1500", "JPY")       # Python
```

- Take the amount, the currency and the order number from your server's order records. Do not use values sent from the browser (a form, a URL, a cookie)
- Pass the amount as a **string** in the form of `amt` (`10.5`, not `10.50`; `10`, not `10.0`). Do not make it from a floating-point number
- The link expires in 15 minutes, and `n` is new every time. Do not pass `exp` and `n` yourself (they are there for the test vector)
- For the same order, create links with the same order number and the same amount. Change the order number only when the amount changes. After the invoice expired or became invalid without payment, to have the customer pay again, create the link with the same order number and a new `exp` and `n` (a new invoice is created)
- The full rules (fields, limits, messages the customer sees) are in the integration kit

## Check with the test vector

```sh
node node/check.js
php php/check.php
python3 python/check.py
```

Each prints `OK` when the signature is `b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f`.
The check uses only made-up values (the secret is `a` repeated 64 times).

# 支払いのリンクを作る（Server-side payment link）

[English](README.md)

**AI に任せるなら、Server-side payment link の導入キット（[`../../kits/`](../../kits/)）を渡してください。手で書くなら、この見本を写してください。**

自分のサーバーで、署名つきの支払いのリンクを作る見本です。ChainNative の API は呼びません。

| file | 中身 |
|---|---|
| `node/make-link.js` | Node.js 18以上。追加の部品なし |
| `php/make_link.php` | PHP 7.3以上。追加の部品なし |
| `python/make_link.py` | Python 3.6以上。追加の部品なし |
| `node/check.js`・`php/check.php`・`python/check.py` | 見本を test vector で動かし、`OK` と出す |

「〜以上」は、見本が動く一番古い版です。実際には、今も直しが出ている版を使ってください。

## 設定（環境変数）

| 名前 | 中身 | 秘密か |
|---|---|---|
| `CN_LINK_SECRET` | リンクの秘密（64字の16進）。**Server-side payment links** のページで **Create secret** を押した時に1回だけ出る | **秘密** |
| `CN_STORE_ID` | Store Id（**Settings** › General） | 秘密でない |
| `CN_KEY_ID` | Key ID（**Server-side payment links** のページ） | 秘密でない |
| `CN_CHECKOUT_ID` | Checkout ID（**How to create a payment link** の画面） | 秘密でない |
| `CN_PAY_BASE` | 支払いのページの住所。末尾に `/` を付けない。本番は `https://checkout.chainnative.io` | 秘密でない |

秘密は、自分でサーバーの設定に入れてください。メール・チャット・AI との会話に貼らない・ページやブラウザに送る JavaScript・ログ・リポジトリに入れないでください。
秘密が正しく入っていない（未設定・空・引用符つき・前後に空白・64字でない・16進でない）時は、見本は計算せずに止まります。

## 使い方

```js
makeLink('A-1001', '1500', 'JPY')        // Node.js
```
```php
make_link('A-1001', '1500', 'JPY');      // PHP
```
```python
make_link("A-1001", "1500", "JPY")       # Python
```

- 額・通貨・注文番号は、自分のサーバーの注文の記録から取る。ブラウザーから届いた値（フォーム・URL・cookie）を使わない
- 額は `amt` の書き方の**文字列**で渡す（`10.50` でなく `10.5`、`10.0` でなく `10`）。浮動小数点の数から作らない
- リンクは15分で切れ、`n` は毎回新しくなります。`exp` と `n` は自分で渡さない（test vector のためのもの）
- 同じ注文には、同じ注文番号・同じ額でリンクを作る。注文番号を変えるのは、額が変わった時だけ。払われないまま請求の期限が切れた後・無効になった後に払い直してもらう時は、同じ注文番号のまま新しい `exp`・`n` でリンクを作る（新しい請求が作られる）
- 決まりの全部（欄・上限・顧客に出る文）は、導入キットにあります

## test vector で確かめる

```sh
node node/check.js
php php/check.php
python3 python/check.py
```

署名が `b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f` なら、どれも `OK` と出します。
確かめには作り物の値だけを使います（秘密は `a` を64字）。

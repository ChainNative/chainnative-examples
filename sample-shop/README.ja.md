# 見本の店（Node.js＋Express）

[English](README.md)

> **これは見本であって、本番用の店ではありません。** Server-side payment link をつなぐ時の部品が、どうかみ合うかを、動く一番小さい形で見せるものです。写して、自分の手元で動かしてください。ChainNative は、この店を公開のデモとして動かしていません。

見本が Node.js なだけで、**手順はどの言語でも同じ**です（PHP・Python は [`../payment-link/`](../payment-link/) と [`../payment-notifications/`](../payment-notifications/) を見てください）。

## 何をするか

商品1つ → 注文を作る → 支払いのリンクを作って、ChainNative の支払いのページへ移す → 支払いの知らせを受けて、注文を支払い済みにする → 戻ったページ（Redirect URL のページ）に、注文の今の状態を出す。

ログイン・在庫・管理画面はありません。注文は `orders.json` の1 file に持ちます。ページの中に支払いの画面を入れる形（Embedded Checkout）は入れていません。

| 道 | 動き |
|---|---|
| `GET /` | 商品のページ（**Buy** のボタン） |
| `POST /orders` | 注文を作り、cookie に覚えて、`/pay` へ |
| `GET /pay` | その注文の支払いのリンクを作り、ChainNative の支払いのページへ移す。同じ注文はいつも同じ `ord`・同じ `amt`。`exp` と `n` は毎回新しい。払われないまま請求の期限が切れた後・無効になった後も、同じ注文番号のまま（顧客が **Pay Now** を押すと、ChainNative が新しい請求を作る）。お金が動いた恐れの後（一部だけ払われた・期限の後に払われた・通らなかった settled）は、新しいリンクを出さない（409。人が決める） |
| `POST /cn-notify` | 支払いの知らせを受ける（署名 → 店 → `eventId` → 注文 → 請求の状態 → 額） |
| `GET /return` | Redirect URL のページ。今の状態を出すだけ。**ここに戻っても、支払い済みにはしない** |

| file | 中身 |
|---|---|
| `server.js` | 店の本体。秘密の確かめと署名の確かめは、`../payment-notifications/node/receive.js` と同じ行 |
| `cn-link.js` | `../payment-link/node/make-link.js` と同じ code に、`module.exports` の1行を足したもの |
| `cn-amount.js` | `../payment-notifications/node/compare-amount.js` と同じ code に、`module.exports` の1行を足したもの |
| `test.js` | 自動の試験（`npm test`）。作り物の値だけを使う |

## 動かし方

Node.js 18以上（今も直しが出ている版を使ってください）。

1. ChainNative の画面で、種類が **Server-side payment link** の Hosted Checkout を作り、リンクの秘密と知らせの秘密を作り、知らせの住所を入れる（導入キットの §1）
   - **Redirect URL** は `https://<自分の店>/return` にする
   - 知らせの住所は、外から届く `https://` の住所で、この店の `/cn-notify` に届くもの
2. 環境変数を入れる。**秘密の2つは、自分で入れる**（メール・チャット・AI との会話に貼らない・リポジトリに入れない。設定のファイルに置く時は、Web から読めず、リポジトリに入らないところに置く）

   | 名前 | 中身 |
   |---|---|
   | `CN_LINK_SECRET` | リンクの秘密（64字の16進） |
   | `CN_NOTIFY_SECRET` | 知らせの秘密（64字の16進。リンクの秘密とは別） |
   | `CN_STORE_ID` | Store Id |
   | `CN_KEY_ID` | Key ID |
   | `CN_CHECKOUT_ID` | Checkout ID |
   | `CN_PAY_BASE` | 支払いのページの住所（本番は `https://checkout.chainnative.io`。末尾に `/` を付けない） |
   | `SHOP_PRICE`・`SHOP_CURRENCY` | 商品の額と通貨。既定は `12.5`・`USD`。額は `amt` の書き方（`12.50` でなく `12.5`）で、店の最低額以上。通貨は店の Default currency |
   | `SHOP_PRODUCT_NAME` | 任意。既定は `Sample item` |
   | `HOST`・`PORT`・`DATA_DIR` | 任意。既定は `127.0.0.1`・`3000`・このディレクトリ（`orders.json` を書くところ） |

3. 入れて、起こす：

   ```sh
   npm install
   npm start
   ```

   秘密が正しく入っていない（未設定・空・引用符つき・前後に空白・64字でない・16進でない）時は、起動の時に止まります。

4. 本物の支払いを試す前に、試しの送り手を向ける（[`../payment-notifications/`](../payment-notifications/) を見てください）。**この手元の試しには、本物の知らせの秘密を使わない**：試し用に作った64字の16進（例 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` で作る）を `CN_NOTIFY_SECRET` にして店を起こし、同じ値を送り手にも入れる。本物の秘密は本番のサーバーの設定にだけ入れ、AI が作業する環境に入れない。試しの注文を3つ作り（`curl -X POST http://localhost:3000/orders` を3回）、`orders.json` から注文番号（`id`）を取って：

   ```sh
   node ../payment-notifications/test-sender/cn-test-sender.js http://localhost:3000/cn-notify <注文 A> <注文 B> <注文 C> 12.5 USD
   ```

## 自動の試験

```sh
npm install
npm test
```

作り物の値で店を起こし、秘密が正しく入っていない時に止まること・リンク・署名の確かめ・戻ったページを確かめ、試しの送り手を走らせ（22行 `OK`）、知らせの1つごとと終わりに `orders.json` を読みます（A は settled でだけ支払い済み・1回だけ・未払いに戻らない・「払いすぎ」の印なし・別の invoiceId の settled の後に人が見る印／B は支払い済み＋「払いすぎ」の印／C は未払い〈processing だけの後も〉）。お金が動いた恐れの後（一部だけ払われた・期限の後に払われた・通らなかった settled だけ）に新しいリンクを出さないこと、署名の正しい空の `eventId` に400を返すこと、払われないまま請求の期限が切れた後・無効になった後に `/pay` が同じ注文番号のリンクを出し、古い請求の expired が新しい請求の後に届いても何も変わらないことも確かめます。手元の外には何も接続しません。

## 本物の店にする時に足すもの

この見本は、本物の店なら必要で、店ごとに作りが違うものを省いています：1 file でなくデータベース・https・cookie の `Secure`・セッション・在庫・2xx を返した後に走り、やり直せる出荷の処理・人が見る印を見る画面・古い `eventId` の記録を消すこと（60日より長く持つ）・要求の数の制限。変える時は導入キットの決まりを守り、試しの送り手をもう一度通してください。

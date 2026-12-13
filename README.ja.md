# ChainNative の導入キットと見本

ChainNative は、サービスの公開の前です。この見本は、加盟店になった後に使えます。

[English](README.md)

ChainNative の支払いを自分のサイトにつなぐための、導入キットと見本の code です。
どちらも無料で使えます。ChainNative の API の鍵は必要ありません。

## 使う機能と、使うもの

| 使う機能 | 使うもの |
|---|---|
| **Hosted Checkout**（Fixed・Top-up）：ボタンで、支払いのページへ移る | 導入キット [`kits/ja/kit-hosted-checkout.md`](kits/ja/kit-hosted-checkout.md) |
| **Embedded Checkout**：自分のページを離れずに払う（ページの上に重ねて開く形・ページの中に置く形） | 導入キット [`kits/ja/kit-embedded-checkout.md`](kits/ja/kit-embedded-checkout.md) |
| **Server-side payment link**：注文ごとに額が変わる支払い。自分のサーバーでリンクを作り、支払いの知らせを受ける | 導入キット [`kits/ja/kit-server-side-payment-link.md`](kits/ja/kit-server-side-payment-link.md)＋見本の code [`server-side-payment-link/`](server-side-payment-link/) |
| **Invoice**・**Payment Request** | つなぐ作業はありません（キットもありません）。店の画面で作ります |

- **Embedded Checkout は、使う前に申し込みが必要です**（重ねて開く形も、ページの中に置く形も）。店の画面の **Support Inquiry** から、「Embedded Checkout を使いたい」と、サイトの住所を添えて送ります。有効にするのも、サイトを登録するのも ChainNative です
- 支払いの知らせは、Server-side payment link の支払いの結果を、自分のサーバーに知らせる仕組みです。設定は、Server-side payment link の Hosted Checkout を作った後（下の「先に用意するもの」）、左のメニューの **Payments** › **Hosted Checkout** › 一覧の、**Type** が **Server-side link** の行の **How to create a payment link** › **Server-side payment links** のページで行います
- 英語のキットは [`kits/en/`](kits/en/) にあります（中身は同じです）

## 始め方 A：AI に任せる

1. 上の表で、使う機能のキットを1つ選ぶ
2. そのファイルを、そのまま自分の AI（Claude Code など）に渡す（ファイルを写して渡します）。渡す前に、キットの §1 の用意を済ませる
3. AI が聞く値を、店の画面から取って渡す。秘密の値は AI との会話に貼らず、自分でサーバーの設定に入れる（Server-side payment link の時）

AI は、書いた後にキットの順で試し、最後に決まった形の結果の表を出します。

## 始め方 B：自分で書く（Server-side payment link）

1. [`server-side-payment-link/sample-shop/`](server-side-payment-link/sample-shop/) を手元で動かす：注文 → リンク → 知らせ → 支払い済み、の部品がどうかみ合うかを、動く一番小さい形で見る
2. [`server-side-payment-link/make-link/`](server-side-payment-link/make-link/) を写す：自分のサーバーで、署名つきの支払いのリンクを作る
3. [`server-side-payment-link/receive-notifications/`](server-side-payment-link/receive-notifications/) を写す：支払いの知らせを受け、署名を確かめ、額を比べる。付いている試しの送り手は、本物と同じ形の知らせを作って自分のサーバーに送り、受けるところを試す道具です（お金はかかりません）。**試しの送り手を通すまで、本番に出さないでください**

## Hosted Checkout・Embedded Checkout を自分で置く時

Hosted Checkout と、Embedded Checkout の重ねて開く形は、店の画面の **Snippet** の HTML を写して使います。Embedded Checkout のページの中に置く形は、**Snippet** の画面から `<script>` の行と Checkout ID を写し、支払いの画面を入れる要素（`<div>` の1行）だけを、キットの §4 の見本の形で自分で書きます。Server-side payment link の Hosted Checkout には **Snippet** がありません。**How to create a payment link** の画面から写します（キットの §2-7）。自分で書く時も、キットの §2 の順と §4 の見本の code を見てください。

## 先に用意するもの

どの機能も、**店にウォレットがつながっていること**が前提です。

**Hosted Checkout**（Fixed・Top-up）

- 左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout** で、**Amount Type** を **Fixed** か **Top-up (customer chooses the amount)** にして1つ作る。**Redirect URL** に、払い終えた顧客が戻る自分のサイトのページを入れる
- 一覧の、使う行の **Snippet** を押し、画面 **Installation Snippet** の **Copy** で HTML を写す

**Embedded Checkout**

- Embedded Checkout の申し込み：店の画面の **Support Inquiry** から、「Embedded Checkout を使いたい」と、サイトの住所を添えて送る（有効にするのも、サイトを登録するのも ChainNative です）
- Embedded Checkout は、Hosted Checkout の支払いの画面を、自分のページを離れずに開く形です。先に、左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout** で、Hosted Checkout を1つ作る（**Amount Type** は **Fixed**・**Top-up (customer chooses the amount)**・**Server-side payment link (your server sets the amount)** のどれでも）。**Redirect URL** に、払い終えた顧客が戻る自分のサイトのページを入れる
- 一覧の、使う行の **Snippet** の画面から、HTML（重ねて開く形）か、`<script>` の行と Checkout ID（ページの中に置く形）を写す。Server-side payment link の Hosted Checkout には **Snippet** がありません。**How to create a payment link** の画面から写します（キットの §2-7）

**Server-side payment link**（店の持ち主〈Owner〉が済ませる）

- **Create Hosted Checkout** で、**Amount Type** を **Server-side payment link (your server sets the amount)** にして1つ作る（**Name shown to customers** と **Redirect URL** を入れる）
- 一覧の、作った行の **How to create a payment link** › **Server-side payment links** のページで **Create secret**（リンクの秘密。この1回しか画面に出ません）。同じページの **Key ID** も控える
- 同じページの **Address** に、知らせを受ける自分のサーバーの URL を入れて **Save**。**Create notification secret**（知らせの秘密。この1回しか画面に出ません）
- **How to create a payment link** の画面の `Checkout ID:` と `Payment link starts with:`、左のメニューの **Settings** の **Store Id** を控える

## 見本の code について

- 見本は Node.js・PHP・Python です。手順は、どの言語でも同じです
- 見本は ChainNative の API を呼びません。全部、自分のサーバーの中で済みます
- npm・Composer（Packagist）・PyPI では配っていません。必要な file を写して使ってください
- どの見本も、秘密を環境変数から読みます。秘密を code に書かない・リポジトリに入れないでください

## 質問と希望

問い合わせのフォームへ：https://apply.chainnative.io/support-form

このリポジトリでは、Issue と Pull Request を受けていません。

## 安全の問題

GitHub の **Report a vulnerability** から非公開で知らせてください。[SECURITY.md](SECURITY.md) を見てください。

## ライセンス

MIT。[LICENSE](LICENSE) を見てください。

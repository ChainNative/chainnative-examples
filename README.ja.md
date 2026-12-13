# ChainNative の見本

ChainNative は、サービスの公開の前です。この見本は、加盟店になった後に使えます。

[English](README.md)

ChainNative の **Server-side payment link**（サーバーで作る支払いのリンク）と **Payment notifications**（支払いの知らせ）の見本の code です。
ChainNative の Server-side payment link の導入キットに載っている code と同じものを、写しやすいように file にしました。

| ディレクトリ | 中身 |
|---|---|
| [`payment-link/`](payment-link/) | 自分のサーバーで、署名つきの支払いのリンクを作る（Node.js・PHP・Python） |
| [`payment-notifications/`](payment-notifications/) | 支払いの知らせを受ける：署名を確かめる・額を比べる（Node.js・PHP・Python）と、試しの送り手 |
| [`sample-shop/`](sample-shop/) | 動く小さな店（Node.js＋Express）：注文 → リンク → 知らせ → 支払い済み |
| [`kits/`](kits/) | 導入キット（日本語・英語）。自分の AI に渡すもの |

- AI に任せるなら、[`kits/`](kits/) の導入キットを自分の AI に渡してください（無料・API の鍵は必要ありません）。手で書くなら、見本を写してください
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

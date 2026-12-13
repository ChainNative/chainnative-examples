# ChainNative 導入キット：Server-side payment link

> 第2版（2026-12）。

## このファイルの使い方

**店の開発者の方へ**：このファイルを、そのまま自分の AI（Claude Code など）に渡してください。AI が、あなたのサーバーに「支払いのリンクを作るところ」と「支払いの知らせを受けるところ」を足します。渡す前に §1の用意を済ませてください。

支払いの知らせは、Server-side payment link の支払いの結果を、自分のサーバーに知らせる仕組みです。設定は、左のメニューの **Payments** › **Hosted Checkout** › 一覧の、**Type** が **Server-side link** の行の **How to create a payment link** › **Server-side payment links** のページで行います（§1-1）。

**このファイルを渡された AI へ**：次の7つを守って作業してください。

1. **このファイルだけで作業する**。ChainNative の API は呼びません（API の鍵はありません）。リンクは自分のサーバーの中で作るだけです。ほかの資料を探しに行く必要はありません
2. **秘密の値を、会話に貼るよう求めない**。秘密は、開発者が自分でサーバーの設定（環境変数など）に入れます。秘密を code・ログ・画面・返事に出さない
3. **分からない値は推測しない**。§1-3のことは、開発者に聞いてから書く
4. **このファイルにない欄・動きを作らない**。リンクの欄は §2-1の8つだけ、知らせの欄は §2-2の11個だけです
5. **§4の見本の code を土台にする**。秘密の確かめ（正しく入っていない時に止まるところ）と、署名の比べ方は消さない
6. **見本にない作りのサイトでは、見本を元に書き直してよい**。ただし §3の決まりは変えない。書き直した後は、必ず §6を通す
7. **書いた後に、§5の順で試し、§6「最後の確かめ」を行う**。code を読んだだけで合格にせず、動かして証拠を出す

## 1. 前提（始める前に必要なもの）

### 1-1. 店の持ち主（Owner）が、ChainNative の画面で済ませておくこと

1. **店にウォレットがつながっていること**
2. **型 Server-side payment link の Hosted Checkout を1つ作る**：左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout** › **Amount Type** で **Server-side payment link (your server sets the amount)** を選ぶ › **Name shown to customers**（顧客に出る店・サービスの名前）と **Redirect URL**（払い終えた顧客が戻る、自分のサイトのページ）を入れて **Create**
3. **リンクの秘密を作る**：一覧の、作った行の **How to create a payment link** › 画面の **Server-side payment links** › **Create secret**。秘密（64字の16進）は**この1回しか画面に出ません**。同じページの **Key ID** も控える
4. **知らせの宛先を入れる**：同じ **Server-side payment links** のページの下の段の **Address** に、知らせを受ける自分のサーバーの URL を入れて **Save**。宛先は店に1つです
   - 使える宛先：`https://` で始まり、口（ポート）は443、外から届く名前（社内・内側の番地は不可）。ユーザー名・パスワードの入った URL と `.onion` は不可
5. **知らせの秘密を作る**：同じ段の **Create notification secret**。秘密（64字の16進）は**この1回しか画面に出ません**。**リンクの秘密とは別のもの**です
6. 知らせは、**宛先と知らせの秘密の両方がある間だけ**送られます。両方がそろう前に起きた出来事は、後から送られません

### 1-2. 自分のサーバーの設定（環境変数）に入れる値

名前は見本です。自分の仕組みに合わせて変えてかまいません。**秘密の2つは、開発者が自分で入れます**（メール・チャット・AI との会話に貼らない）。

| 環境変数 | 中身 | どこで見るか | 秘密か |
|---|---|---|---|
| `CN_LINK_SECRET` | リンクの秘密（64字の16進） | **Server-side payment links** のページで **Create secret** を押した時の1回だけ | **秘密** |
| `CN_NOTIFY_SECRET` | 知らせの秘密（64字の16進） | 同じページで **Create notification secret** を押した時の1回だけ | **秘密** |
| `CN_KEY_ID` | Key ID（英数字8〜32字） | **Server-side payment links** のページ。ページから写した値のまま使う | 秘密ではない |
| `CN_CHECKOUT_ID` | Checkout ID（英小文字と数字20〜32字） | **How to create a payment link** の画面の `Checkout ID:`（**Copy** で写せる） | 秘密ではない |
| `CN_STORE_ID` | Store Id | 左のメニューの **Settings**（General のページ）の **Store Id** | 秘密ではない |
| `CN_PAY_BASE` | 支払いのページの住所 | **How to create a payment link** の画面の `Payment link starts with:` の値のうち、`/pay/` より前。**末尾に `/` を付けない**。本番は `https://checkout.chainnative.io` | 秘密ではない |

- 環境変数を使えない仕組みでは、サイトの設定ファイルに置いてかまいません。ただし、Web から読めないところ・リポジトリに入らないところに置き、リンクを作るところと知らせを受けるところ（管理用の道具・定期の処理も含む）の両方から読めるようにする
- 秘密は店に1つで、店の全部の Server-side payment link の Hosted Checkout に共通です（Key ID も同じ）
- 秘密をなくした時は、同じページの **Replace secret** で新しい秘密を作ります（Key ID も新しくなります）。古い秘密で署名したリンクは、入れ替えから61分は使えます。**知らせの秘密の入れ替えには、この猶予がありません**（入れ替えた時から新しい秘密だけで署名されます）

### 1-3. AI が、書く前に開発者に聞くこと

1. サーバーの言語と枠組み（§4の見本は Node.js・PHP・Python）
2. 注文を持っているところ（表・ファイルなど）と、**注文番号・額・通貨**の欄の名前。**「支払い済み」の印**をどこに付けるか
3. 知らせを受けるところ。次の2つを分けて聞く
   - 自分のサーバーの中で、知らせを待ち受ける道（例 `/cn-notify`）
   - **Address** に入れた、外から届く `https://` の URL（§1-1の4。上の道に届くもの）。手元で §5の (1) を試す間は、送り手を `http://localhost:…` に向けてかまいません（Address に入れる URL とは別です）
4. **Redirect URL** のページ（払い終えた顧客が戻るページ）があるか
5. 店の通貨（**Default currency**）。リンクの通貨（`cur`）は、これと同じでなければ断られます

## 2. やることの順番

**リンクを作る → 知らせを受ける → 注文を支払い済みにする**、の3つです。書いた後に、§5の順で試します。

顧客に見える流れ：自分のサイトから ChainNative のページへ移る →「支払う」のページ（見出し **Confirm your payment**）で **Pay Now** を押す → 支払いの画面 → 払い終えると、**Redirect URL** のページへ自動で戻る。

### 2-1. リンクを作る

注文ごとに、自分のサーバーの中でリンクを作り、顧客をそのリンクへ移します（買い物の最後のページから移す・メールで送る、など）。

**リンクの形**

```
<CN_PAY_BASE>/pay/<Checkout ID>?v=1&kid=<Key ID>&ord=<注文番号>&amt=<額>&cur=<通貨>&exp=<期限>&n=<乱数>&sig=<署名>
```

- リンクは必ず **ChainNative の支払いのページの住所**で始まります（`https://` で始まり、`/pay/` より前に道〈パス〉は付きません）。**自分のサイトの住所で作ったリンクは使えません**

| 欄 | 中身 | 決まり（守らないと断られる） |
|---|---|---|
| `v` | 形の版 | いつも `1` |
| `kid` | Key ID | ページから写した値のまま |
| `ord` | 自分の注文番号 | 英数字と `.` `_` `-` だけで1〜64字（日本語・空白・`#`・`/` は使えない） |
| `amt` | 額 | 数字と小数点だけ。**先頭に余分な0を付けない**（`01` は不可）・**小数の末尾に0を付けない**（`10.50` ではなく `10.5`、`10.0` ではなく `10`）・整数の部分は10桁まで・小数は8桁まで。`.5`・`5.`・`0.0` の形は使えない（`0.5`・`5` と書く）。`1e3` のような書き方・符号・桁区切りの `,` は不可。0より大きい額 |
| `cur` | 通貨 | その Hosted Checkout の通貨（店の Default currency）と同じ。英大文字3〜5字。例 `USD`・`JPY` |
| `exp` | リンクの期限 | Unix 時刻（秒）の10桁。**今から60分以内**の時刻（過ぎたリンクは期限切れ。60分より先の時刻も断られる。時計のずれは60秒まで許される） |
| `n` | 1回きりの乱数 | リンクを作るたびに新しく作る。**英数字と `-` `_` だけで22〜43字**（見本は16バイトの乱数を base64url にした22字） |
| `sig` | 署名 | 小文字の16進64字（下の「署名の作り方」） |

- 自分の注文番号に、`ord` に使えない字が入りうる時は、決まりに合う別の番号（内部の番号など）を `ord` に使い、注文との対応を自分の側で持つ
- 自分の注文の額が `12.50` のような書き方で入っている時は、`amt` の決まりの書き方（`12.5`）に直してからリンクと署名に入れる。直すのは文字の上で行う（小数の末尾の0を落とす。小数がなくなれば小数点も落とす）。数（浮動小数点）にしてから戻さない
- リンク全体で **1024バイトまで**
- 上の8つ以外の欄を足さない・同じ欄を2回入れない（どちらも断られます）
- 欄は、上の形の順で作る
- **戻り先（Redirect URL）・顧客の名前・メールは、リンクに入れません**（入れる欄がありません）。払い終えた後は、その Hosted Checkout の今の Redirect URL に戻ります
- **Redirect URL は Hosted Checkout に1つで、注文ごとには変わりません。戻る時に注文番号が付くことも当てにしない**。戻ったページでどの注文かを知りたい時は、自分のサイトの側（session・cookie など）で持つ

**署名の作り方**

次の **9行**を、改行（`\n`。`\r\n` ではない）でつないだ1つの文字列を作ります（**最後の行の後に改行を付けない**）。

```
CN-RECEIVE-v1
<Store Id>
<Key ID>
<Checkout ID>
<ord>
<amt>
<cur>
<exp>
<n>
```

1. 1行目はいつも `CN-RECEIVE-v1`（大文字）
2. 5〜9行目には、**リンクに入れる値と1字も違わない文字列**を入れる（額を数に直して書き直さない。`10.5` をリンクに入れるなら、署名の文も `10.5`）
3. この文字列（UTF-8）の **HMAC-SHA256** を計算する。鍵は、**秘密（64字の16進）をバイト列（32バイト）に戻したもの**（16進の文字列をそのまま鍵にしない）
4. 結果を**小文字の16進（64字）**にしたものが `sig`

**確かめ用の見本**（作り物の値。自分の code がこの `sig` を出せば、作り方は合っています）

| 値 | 見本 |
|---|---|
| 秘密 | `a` を64字（`aaaa…aaaa`） |
| Store Id | `ExampleStore1234` |
| Key ID | `kid12345` |
| Checkout ID | `clx0abcdefghijklmnopqrst` |
| `ord`・`amt`・`cur`・`exp`・`n` | `ORDER-1`・`12.5`・`USD`・`1795000000`・`AAAAAAAAAAAAAAAAAAAAAA` |
| **`sig`** | **`b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f`** |

**同じ注文番号の扱い**

- **同じ注文番号・同じ額のリンクは、同じ請求になります**（何回開かれても、リンクを作り直しても、二重に請求しません）。これは、未払いの間と、払って承認を待っている間です
- **払い終わった後**に、同じ注文番号のリンクを開いて **Pay Now** を押すと、「A payment has already been made for this order. Please contact the shop.」と出て、新しい請求は作られません
- **同じ注文番号で額（か通貨）を変えたリンクは断られます**。注文の額を変えた時（カートを変えた時など）は、**注文番号を変えて**新しいリンクを作る
- **期限の切れたリンク**は使えません。顧客に新しいリンクを渡す時は、新しい `exp`・新しい `n` で作り直す
- **払われないまま請求の期限が切れた後**（§2-2の `receive.invoice.expired`）・**請求が無効になった後**（`receive.invoice.invalid`）に、もう一度払ってもらう時は、**同じ注文番号・同じ額のまま**、新しい `exp`・新しい `n` でリンクを作り直す（顧客が **Pay Now** を押すと、新しい請求が作られます。注文番号を変える必要はありません）。**入金が見えた後に無効になった時**は、同じ注文番号のリンクは下の「A payment has already been made for this order. …」で断られます（人が見る）。ただし、下の**消えない印**のある注文には、新しいリンクを自動で出さない
- **一部だけ払われた・期限の後に払われた後**（`receive.invoice.partial`・`receive.invoice.paidLate`）は、お金が動いているので、同じ注文番号のリンクは「A payment has already been made for this order. …」で断られます。`receive.invoice.partial`・`receive.invoice.paidLate`・額や通貨が合わない settled・足りない settled を**一度でも**受けた注文には、**消えない印**（お金が動いた恐れ）を付ける。新しいリンクを出すかは、請求の今の状態ではなく、**この印**で見る（後から届いた知らせで請求の状態が変わっても、印は消さない。`invoiceId` のない知らせでも付ける）。印のある注文には、人が決めるまで、新しいリンクを自動で出さない。足りない分などをもう一度請求すると人が決めた時は、注文番号を変えて作る
- **リンクを開いただけでは請求は作られません**。顧客が **Pay Now** を押した時に作られます
- **額は、店の最低額（既定は10 USD 相当）以上にする**。最低額は、左のメニューの **Settings** の **Checkout Appearance** に出ています（ChainNative が管理する値で、店の画面では変えられません）。最低額より小さい額のリンクは、開けますが、**Pay Now** を押した時に断られます（下の表）。自分のサーバーで先に断るかは任意です（断るなら、最低額は設定の値として持ち、code に直に書かない）

**リンクが断られた時に、顧客に出る文**

リンクを開いた時に出る文（このページには Pay Now のボタンは出ません）

| 出る文 | 主な原因 | 直し方 |
|---|---|---|
| This payment link cannot be used. Please contact the shop. | 署名が合わない（秘密・Key ID・Store Id・Checkout ID の取り違え、署名の文とリンクの値が1字違う、欄の決まり違反）／リンクの額が書き換えられた | 上の確かめ用の見本で、自分の code の `sig` を確かめる。環境変数の値を、画面の値と見比べる |
| This payment link has expired. Please ask the shop for a new link. | `exp` を過ぎた | 新しい `exp`・`n` でリンクを作り直して渡す |

**Pay Now** を押した後に、ボタンの下に出る文（請求は作られません。もう一度押すには、ページを開き直します）

| 出る文 | 主な原因 | 直し方 |
|---|---|---|
| The details of this order have changed. Please contact the shop. | 同じ注文番号で、前と違う額（か通貨）のリンクを作った（署名は正しい） | 額を変えた注文は、注文番号を変えてリンクを作る |
| A payment has already been made for this order. Please contact the shop. | その注文番号には、もう支払いがある（払い終わった・一部だけ払われた・期限の後に払われた・入金が見えた後に請求が無効になった） | 自分の注文の状態を見る。新しいリンクを自動で出さない |
| Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <額> <通貨>. | 額が店の最低額より小さい | 最低額以上の注文でリンクを作る |
| We are checking this order. Please wait a moment and try again. | 請求を用意している最中・期限の切れる間際・ChainNative の側で確かめが済んでいない | 少し待って、ページを開き直して押してもらう。続く時は ChainNative のサポートへ |

- 開いた時にも押した時にも出ることがある文：「Too many requests, please try again later」＝短い間に何度も開いた・押した（同じ注文番号で **Pay Now** を続けて何度も押した時も）。少し待ってから開いて（押して）もらう。試す時も、同じ注文で続けて何度も押さない

### 2-2. 知らせを受ける

Server-side payment link から作られた請求が、作られた・払われた・確定した・期限が切れた等の時に、ChainNative が §1-1の4の宛先に知らせを送ります。

- `POST`・本文は JSON・見出し **`ChainNative-Sig: sha256=<16 進 64 字>`**（見出しの名前は、大文字・小文字を区別せずに読んでかまいません）
- この知らせは、店の **Webhooks** とは**別の仕組み**です（宛先・秘密・署名の作り方が別です）。Server-side payment link の支払いを機械で締める時は、この知らせを使います

**本文の欄（11個）**

| 欄 | 中身 |
|---|---|
| `eventId` | 知らせの番号（`cnre_` で始まる）。**送り直しでも同じ**＝2回届いたら、これで見分けて2回目を捨てる |
| `type` | 種類（下の表） |
| `deliveredAt` | 送った時刻（Unix 秒。送り直すたびに新しい時刻） |
| `occurredAt` | 出来事の時刻（Unix 秒。送り直しでも同じ） |
| `storeId` | 店の Store Id。自分の店のものかを確かめる |
| `merchantOrderId` | リンクの `ord`（自分の注文番号） |
| `invoiceId` | ChainNative の請求の番号 |
| `status` | その出来事の時の請求の状態 |
| `amount` | 請求額（文字列。リンクの `amt` と同じ書き方＝末尾の0なし） |
| `currency` | 請求の通貨 |
| `paidAmount` | 払われた額の合計（文字列）。ビットコイン・USDT のどちらで払われても、請求の通貨に直した額です（`currency` と同じ通貨） |

**`type` の種類と、自分のサーバーがすること**（何をするかは、`status` の字ではなく **`type`** で決める）

| `type` | いつ | すること |
|---|---|---|
| `receive.invoice.created` | 請求ができた（顧客が Pay Now を押した） | 控えるだけ |
| `receive.invoice.processing` | 入金が見えた（承認待ち） | まだ支払い済みにしない |
| `receive.invoice.settled` | 払い終わった | **額を突き合わせて**支払い済みにする（§2-3） |
| `receive.invoice.expired` | 払われないまま期限が切れた | 支払い済みにしない。注文を取り消す前に、同じ注文に別の請求がないか見る（同じ注文番号でリンクを作り直すと新しい請求が作られるので、古い請求の expired が新しい請求の後に届いても、注文を取り消さない） |
| `receive.invoice.partial` | 一部だけ払われて期限が切れた | 支払い済みにしない。人が見る（足りない分・返金を顧客と話す） |
| `receive.invoice.paidLate` | 期限が切れた後に払われた | 人が見て決める（受けるか・返すか） |
| `receive.invoice.invalid` | 請求が無効になった | 支払い済みにしない |

- **この表にない `type` が届いた時は、2xx を返して何もしない**（落ちない・注文を変えない）（`eventId` を控えるところまでは行ってよい）

**署名の確かめ方**（届いた知らせが ChainNative からのもので、途中で変えられていないこと）

1. 受け取った本文を、**読み直す前のバイト列のまま**取り出す（JSON を読んでから書き直したもので計算しない。欄の順・空白・`Content-Type` の値は当てにしない）
2. そのバイト列の **HMAC-SHA256** を計算する。鍵は **知らせの秘密（64字の16進）をバイト列（32バイト）に戻したもの**
3. 小文字の16進にして、頭に `sha256=` を付ける
4. 見出し `ChainNative-Sig` の値と、**長さを含めて一定時間で**比べる（`timingSafeEqual`・`hash_equals`・`compare_digest`）。違えば捨てる（401などを返す）
5. **知らせの秘密が正しく入っていない時（未設定・空・引用符つき・前後に空白・64字でない・16進でない）は、計算をせずに止まる**（起動の時に止める・要求には500を返す。**200を返さない**）。空の鍵で計算すると、だれでも偽の「払い終わった」を作れます

> 店の Webhooks の署名は「秘密の文字列（UTF-8）」を鍵にします。この知らせは「**16進を戻したバイト**」を鍵にします。同じ書き方で計算すると合いません

**答え方と送り直し**

- 受け取ったら、すぐ **2xx**（200など）を返す。重い処理は2xx を返した後に。数秒で終わる処理なら、2xx の前に済ませてかまいません（答えた後に処理を続けられない仕組みでも同じ。その時は、処理に失敗したら5xx を返す＝送り直されます）
- 2xx を返した後に自分の処理が失敗しても、知らせは送り直されません。受けた知らせを自分の側に控えて、後でやり直せる形にする
- `storeId` が自分の店でない知らせは、2xx を返して処理しない
- 処理の中のエラー（§4-3の額の比べ方が止まった時など）は捕まえて、5xx を返すか、人が見る印を付ける（捕まえないと、仕組みの設定によっては200が返り、送り直されず印も付きません）
- 署名は合うのに本文が読めない時（JSON でない・`eventId` がない・空）は、**落ちずに** 400を返し、注文は変えない（**Sent notifications** に失敗として残るので、気づけます）
- **2xx 以外はすべて失敗**として、自動で送り直されます（4xx も・時間切れ・つながらない時も。転送〈3xx〉は追いかけず失敗）。自動の送り直しは**約1時間**です。その後は、店の持ち主が **Server-side payment links** のページの **Sent notifications** の **Send again** で、手で送り直せます（手で送り直しても `eventId` は同じ。記録は60日残ります）
- **届く順は決まっていません**（送り直しで入れ替わることがあります）

### 2-3. 注文を支払い済みにする

知らせを受けたところで、この順に処理します。

1. 署名を確かめる（§2-2）。合わなければ401を返して終わる。署名は合うのに本文が読めない時（JSON でない・`eventId` がない・空）は、400を返して終わる
2. `storeId` が自分の店（`CN_STORE_ID`）かを見る。違えば2xx を返して終わる
3. `eventId` を前に受けたかを見る。受けていれば2xx を返して終わる（**同じ知らせは1回だけ処理する**）。受けていなければ `eventId` を控える
   - **`eventId` の控えと注文の更新（4〜6）は、1つのまとまり（transaction）で書く**。処理に失敗して5xx を返す時は、`eventId` の控えも残さない（残すと、送り直しが「前に受けた」で捨てられ、払われた注文が支払い済みにならない）
   - `eventId` は、重なりを許さない鍵にする（同じ知らせが同時に2通届いても、1つだけを処理する）
   - `eventId` の控えは、60日より長く持つ（知らせは60日の間、手で送り直せます）
4. `merchantOrderId` で自分の注文を探す。見つからない時は、知らせを控えて2xx を返して終わる（人が見る）
5. 請求の状態を、**`invoiceId` ごと**に持つ。届いた知らせで状態を上書きしてよいのは、状態が強くなる時か、同じ強さで `occurredAt` が新しい時だけ。強さは **created ＜ processing ＜ expired・partial・paidLate・invalid（この4つは同じ強さ）＜ settled**。**一度支払い済みにした注文は、後から何が届いても未払いに戻さない**（知らせは順番どおりに届くとは限りません）
6. `type` が `receive.invoice.settled` の時だけ、次の3つを見る。**3つとも通った時だけ**、注文を支払い済みにする
   - `amount` が、自分の注文の額と同じ。**リンクの `amt` に入れた文字列と文字で同じ**であることで見る（注文の額が `12.50` のような書き方で入っているなら、`amt` と同じ書き方に直してから比べるか、§4-3の比べ方で同じ〈0〉であることを見る）
   - `currency` が、自分の注文の通貨と**文字で**同じ
   - `paidAmount` が `amount` **以上**（下の「額の比べ方」で比べる）
   通らない時は支払い済みにせず、人が見る印を付ける（§2-1の消えない印も付ける）。`paidAmount` が `amount` より **1% を超えて**大きい時だけ、支払い済みにした上で「払いすぎ」の印を付ける（差額をどうするかは人が決める）。それより小さい差は、普通の支払いとして扱い、印を付けない
7. 2xx を返す

**額の比べ方**

- 払う額は、支払いに使う通貨の最小の単位（ビットコインは0.00000001 BTC、USDT は0.000001 USDT）に切り上げて決まります。そのため、ちょうど払われた時でも、通貨によっては `paidAmount` が `amount` より少し大きく出ることがあります。`paidAmount` と `amount` が同じであることを、支払い済みの条件にしない。この小さい差に「払いすぎ」の印を付けない
- `amount`・`paidAmount` は、数字と小数点だけの文字列です（小数は8桁まで）。**浮動小数点（`parseFloat`・`float`）で比べない**。小数の部分の後ろに0を足して8桁にそろえ、整数の部分とつないだ整数どうしで比べる。「1% を超えて大きい」は、`paidAmount` × 100＞ `amount` × 101を、その整数で比べる（見本の code＝§4-3）

- 未払いの注文を時間で自動で取り消す仕組みがある時は、請求が終わった知らせ（`receive.invoice.expired`・`invalid`）が届く前に取り消さない。取り消した後の注文に settled が届いた時は、人が見る印を付ける
- **Redirect URL のページに顧客が戻ったことを、支払いの証拠にしない**。戻り先のページでは注文の今の状態を出し、支払い済みにするのは上の6だけにする。商品もそこでは渡さない
- 支払い済みにした注文に、もう一度 settled の知らせが来ても（別の `eventId` でも）、二重に出荷・付与をしない。それが**別の `invoiceId`** の settled だった時は、二重に払われた恐れがあるので、人が見る印を付ける（返金などは人が決める）

## 3. 守る決まり

### 3-1. つなぐ時の決まり

1. **秘密をページに出さない**：リンクの秘密・知らせの秘密は、自分のサーバーの中だけに置く。顧客のブラウザーで動く JavaScript・アプリ・サイトの HTML に入れない（入れると、だれでも好きな額のリンクを作れます）。code に直に書かず、環境変数などから読む。ログ・エラーの文にも出さない
2. **同じ注文は同じ請求を使う**：同じ注文には、同じ注文番号（`ord`）と同じ額でリンクを作る。顧客がページを開き直すたびに注文番号を変えない。注文番号を変えるのは、額を変えた時だけ。請求の期限が切れた後・無効になった後に、もう一度払ってもらう時も、同じ注文番号のまま新しいリンクを作る（§2-1。お金が動いた注文に、人が決めてもう一度請求する時は、注文番号を変える）
3. **知らせは2回届いても1回だけ処理する**：`eventId` で見分ける（§2-3の3）
4. **支払い済みにするのは、署名が合い・自分の店の知らせで・`type` が `receive.invoice.settled` で・額と通貨が合い・`paidAmount` が `amount` 以上の時だけ**（§2-3）。「払いすぎ」の印は、1% を超えて多い時だけ
5. **秘密が正しく入っていない時は止まる**：空の鍵で署名を計算する code を書かない（§4の見本の確かめを消さない）
6. **額は文字列で扱う**：`amt` は文字列で渡す（`10.5`・`1500`）。数（浮動小数点）から作ると `10.50` や `1e-7` のような形になり、断られることがあります。知らせの額も、浮動小数点で比べない（§2-3の「額の比べ方」）
7. **リンクの期限は60分まで**（見本は15分）。`n` は毎回新しく作る
8. **ChainNative の API を呼ばない**：リンクを作るのに必要なのは §1-2の値だけです
9. **リンクの額・通貨・注文番号は、自分のサーバーの注文の記録から取る**：ブラウザーから届いた値（フォーム・URL・cookie）を `amt`・`cur`・`ord` に使わない
10. **1つの店で、2つ以上の仕組み（サイト・アプリ）からリンクを作る時は、注文番号を重ねない**：秘密と知らせの宛先は店に1つで、知らせには、どの仕組みの注文かを見分ける欄がありません

### 3-2. サーバーの守り

1. **言語と、サイトの仕組み（本体・部品）を、サポート中の版の最新に保つ**
2. **秘密が漏れたと思ったら、すぐ入れ替える**（**Server-side payment links** のページ）。リンクの秘密は **Replace secret** の後に **Stop the old secret now** も押す（押さないと、古い秘密は61分使えます）。知らせの秘密は **Replace notification secret**（入れ替えた時から、古い秘密は使えません）。入れ替えた後、自分のサーバーの設定も新しい値にする
3. **自分のサーバーにあるのは秘密2つだけで、ウォレットの鍵はありません**。秘密が漏れても、ウォレットのお金は動かせません。漏れた時に起きうるのは、勝手な額のリンクを作られること（リンクの秘密）と、偽の「払い終わった」を送られること（知らせの秘密）です

## 4. 見本の code（Node.js・PHP・Python）

見本の「○○ 以上」は、**見本が動く最低の版**です。実際に動かす版は、サポート中の版（直しが出ている版）を使ってください。

### 4-1. リンクを作る

どれも同じ動きです：環境変数から秘密と4つの値（Store Id・Key ID・Checkout ID・支払いのページの住所）を読み、注文番号・額・通貨を受け取って、15分後に切れるリンクを返します。秘密が未設定・空・引用符つき・前後に空白・64字でない・16進でない時は、計算をせずに止まります。4つの値のどれかが未設定・空の時も止まります。

- 関数の引数 `exp`・`n` は、§2-1の確かめ用の見本のためのものです。普段は渡さず（渡さなければ `exp` は15分後・`n` は新しい乱数になります）、`n` は毎回新しく作ります
- 3つとも、§2-1の確かめ用の見本の値（`exp` と `n` も見本の値を渡す）で `b50f38cf…2c11517f` が出ます

**Node.js（18以上。追加の部品は不要）**

```js
const crypto = require('node:crypto');

const SECRET_HEX  = process.env.CN_LINK_SECRET ?? '';  // 秘密（64 字の 16 進）
const STORE_ID    = process.env.CN_STORE_ID;     // Settings › General の Store Id
const KEY_ID      = process.env.CN_KEY_ID;       // Key ID
const CHECKOUT_ID = process.env.CN_CHECKOUT_ID;  // Checkout ID
const BASE        = process.env.CN_PAY_BASE;     // 例 https://checkout.chainnative.io（本番）

// 秘密が正しく入っていない（未設定・空・引用符つき・前後に空白・64 字でない・16 進でない）時は、ここで止まる
if (!/^[0-9a-f]{64}$/.test(SECRET_HEX)) {
  throw new Error('CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)');
}
const KEY = Buffer.from(SECRET_HEX, 'hex');      // 32 バイト
// 4 つの値（Store Id・Key ID・Checkout ID・支払いのページの住所）のどれかが未設定・空の時も、ここで止まる
for (const [name, value] of [['CN_STORE_ID', STORE_ID], ['CN_KEY_ID', KEY_ID], ['CN_CHECKOUT_ID', CHECKOUT_ID], ['CN_PAY_BASE', BASE]]) {
  if (!value) throw new Error(`${name} is not set`);
}

function makeLink(ord, amt, cur, exp, n) {
  exp = exp ?? String(Math.floor(Date.now() / 1000) + 15 * 60);   // 15 分後（60 分まで）
  n = n ?? crypto.randomBytes(16).toString('base64url');           // 22 字
  const base = ['CN-RECEIVE-v1', STORE_ID, KEY_ID, CHECKOUT_ID, ord, amt, cur, exp, n].join('\n');
  const sig = crypto.createHmac('sha256', KEY).update(base, 'utf8').digest('hex');
  const q = new URLSearchParams({ v: '1', kid: KEY_ID, ord, amt, cur, exp, n, sig });
  return `${BASE}/pay/${CHECKOUT_ID}?${q}`;
}

// 例：makeLink('A-1001', '1500', 'JPY')
```

**PHP（7.3以上。追加の部品は不要）**

```php
<?php
function make_link(string $ord, string $amt, string $cur, ?string $exp = null, ?string $n = null): string {
    $secretHex  = getenv('CN_LINK_SECRET');  // 秘密（64 字の 16 進）
    $storeId    = getenv('CN_STORE_ID');     // Settings › General の Store Id
    $keyId      = getenv('CN_KEY_ID');       // Key ID
    $checkoutId = getenv('CN_CHECKOUT_ID');  // Checkout ID
    $payBase    = getenv('CN_PAY_BASE');     // 例 https://checkout.chainnative.io（本番）
    // 秘密が正しく入っていない（未設定・空・引用符つき・前後に空白・64 字でない・16 進でない）時は、ここで止まる
    if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
        throw new RuntimeException('CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)');
    }
    $key = hex2bin($secretHex);              // 32 バイト
    // 4 つの値（Store Id・Key ID・Checkout ID・支払いのページの住所）のどれかが未設定・空の時も、ここで止まる
    foreach (['CN_STORE_ID' => $storeId, 'CN_KEY_ID' => $keyId, 'CN_CHECKOUT_ID' => $checkoutId, 'CN_PAY_BASE' => $payBase] as $name => $value) {
        if (!is_string($value) || $value === '') throw new RuntimeException("$name is not set");
    }
    $exp = $exp ?? (string)(time() + 15 * 60);                                   // 15 分後（60 分まで）
    $n   = $n ?? rtrim(strtr(base64_encode(random_bytes(16)), '+/', '-_'), '='); // 22 字
    $base = implode("\n", ['CN-RECEIVE-v1', $storeId, $keyId, $checkoutId, $ord, $amt, $cur, $exp, $n]);
    $sig  = hash_hmac('sha256', $base, $key);
    $q = http_build_query(['v' => '1', 'kid' => $keyId, 'ord' => $ord, 'amt' => $amt,
                           'cur' => $cur, 'exp' => $exp, 'n' => $n, 'sig' => $sig]);
    return "$payBase/pay/$checkoutId?$q";
}

// 例：make_link('A-1001', '1500', 'JPY');
```

**Python（3.6以上。追加の部品は不要）**

```python
import base64, hashlib, hmac, os, re, secrets, time
from urllib.parse import urlencode

SECRET_HEX  = os.environ.get("CN_LINK_SECRET", "")  # 秘密（64 字の 16 進）
STORE_ID    = os.environ["CN_STORE_ID"]      # Settings › General の Store Id
KEY_ID      = os.environ["CN_KEY_ID"]        # Key ID
CHECKOUT_ID = os.environ["CN_CHECKOUT_ID"]   # Checkout ID
PAY_BASE    = os.environ["CN_PAY_BASE"]      # 例 https://checkout.chainnative.io（本番）

# 秘密が正しく入っていない（未設定・空・引用符つき・前後に空白・64 字でない・16 進でない）時は、ここで止まる
if not re.fullmatch(r"[0-9a-f]{64}", SECRET_HEX):
    raise RuntimeError("CN_LINK_SECRET must be the 64-character hex secret (no quotes, no spaces)")
KEY = bytes.fromhex(SECRET_HEX)              # 32 バイト
# 4 つの値（Store Id・Key ID・Checkout ID・支払いのページの住所）のどれかが空の時も、ここで止まる（未設定は上で止まる）
for name, value in [("CN_STORE_ID", STORE_ID), ("CN_KEY_ID", KEY_ID), ("CN_CHECKOUT_ID", CHECKOUT_ID), ("CN_PAY_BASE", PAY_BASE)]:
    if not value:
        raise RuntimeError(name + " is not set")

def make_link(ord, amt, cur, exp=None, n=None):
    exp = exp or str(int(time.time()) + 15 * 60)                                    # 15 分後（60 分まで）
    n = n or base64.urlsafe_b64encode(secrets.token_bytes(16)).decode().rstrip("=")  # 22 字
    base = "\n".join(["CN-RECEIVE-v1", STORE_ID, KEY_ID, CHECKOUT_ID, ord, amt, cur, exp, n])
    sig = hmac.new(KEY, base.encode("utf-8"), hashlib.sha256).hexdigest()
    q = urlencode({"v": "1", "kid": KEY_ID, "ord": ord, "amt": amt, "cur": cur, "exp": exp, "n": n, "sig": sig})
    return f"{PAY_BASE}/pay/{CHECKOUT_ID}?{q}"

# 例：make_link("A-1001", "1500", "JPY")
```

### 4-2. 知らせを受ける（署名を確かめるところまで）

署名を確かめた後の処理（§2-3の2〜7）は、自分の注文の持ち方に合わせて足します。

**Node.js（Express の例）**

```js
// Node.js（Express の例）：本文はバイト列のまま受ける
const crypto = require('node:crypto');
const express = require('express');
const app = express();

// 知らせの秘密が正しく入っていない時は、起動の時にここで止まる
const NOTIFY_SECRET_HEX = process.env.CN_NOTIFY_SECRET ?? '';
if (!/^[0-9a-f]{64}$/.test(NOTIFY_SECRET_HEX)) {
  throw new Error('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
}
const NOTIFY_KEY = Buffer.from(NOTIFY_SECRET_HEX, 'hex');   // 32 バイト

// Content-Type の値に関わらず、本文をバイト列のまま受ける
app.post('/cn-notify', express.raw({ type: () => true }), (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const want = Buffer.from('sha256=' + crypto.createHmac('sha256', NOTIFY_KEY).update(body).digest('hex'), 'utf8');
  const got = Buffer.from(req.get('ChainNative-Sig') || '', 'utf8');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.sendStatus(401);
  let ev;
  try { ev = JSON.parse(body.toString('utf8')); } catch (e) { return res.sendStatus(400); }
  if (!ev || typeof ev.eventId !== 'string' || ev.eventId === '') return res.sendStatus(400);   // 署名は合うが読めない本文
  // ev.storeId が自分の店か・ev.eventId を前に受けたか を見てから処理する
  res.sendStatus(200);
});
// app.listen(…) は自分の仕組みに合わせて
```

**PHP**

```php
<?php
// 知らせの秘密が正しく入っていない時は、計算をせずに 500 で止まる（200 を返さない）
$secretHex = getenv('CN_NOTIFY_SECRET');
if (!is_string($secretHex) || !preg_match('/^[0-9a-f]{64}$/D', $secretHex)) {
    error_log('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
    http_response_code(500);
    exit;
}
$key  = hex2bin($secretHex);                 // 32 バイト
// 本文は 100 KB まで読む（Express の既定と同じ）。それより大きい本文には 413
$raw  = file_get_contents('php://input', false, null, 0, 100 * 1024 + 1);
if (!is_string($raw) || strlen($raw) > 100 * 1024) { http_response_code(413); exit; }
$want = 'sha256=' . hash_hmac('sha256', $raw, $key);
$got  = $_SERVER['HTTP_CHAINNATIVE_SIG'] ?? '';
if (!hash_equals($want, $got)) { http_response_code(401); exit; }
$ev = json_decode($raw, true);
if (!is_array($ev) || !is_string($ev['eventId'] ?? null) || $ev['eventId'] === '') { http_response_code(400); exit; }   // 署名は合うが読めない本文
// $ev['storeId'] が自分の店か・$ev['eventId'] を前に受けたか を見てから処理する
http_response_code(200);
```

**Python（Flask の例）**

```python
# Python（Flask の例）
import hashlib, hmac, json, os, re
from flask import Flask, request

# 知らせの秘密が正しく入っていない時は、起動の時にここで止まる
NOTIFY_SECRET_HEX = os.environ.get("CN_NOTIFY_SECRET", "")
if not re.fullmatch(r"[0-9a-f]{64}", NOTIFY_SECRET_HEX):
    raise RuntimeError("CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)")
NOTIFY_KEY = bytes.fromhex(NOTIFY_SECRET_HEX)   # 32 バイト

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024   # 本文は 100 KB まで（Express の既定と同じ）。それより大きい本文には 413

@app.post("/cn-notify")
def cn_notify():
    raw = request.get_data()
    want = b"sha256=" + hmac.new(NOTIFY_KEY, raw, hashlib.sha256).hexdigest().encode("ascii")
    got = request.headers.get("ChainNative-Sig", "").encode("utf-8")
    if not hmac.compare_digest(got, want):
        return "", 401
    try:
        ev = json.loads(raw)
    except ValueError:
        return "", 400
    if not isinstance(ev, dict) or not isinstance(ev.get("eventId"), str) or ev["eventId"] == "":
        return "", 400   # 署名は合うが読めない本文
    # ev["storeId"] が自分の店か・ev["eventId"] を前に受けたか を見てから処理する
    return "", 200
```

### 4-3. 額を比べる（浮動小数点を使わない）

この関数が受けるのは、数字と小数点だけの文字列で、**小数は8桁まで**です（例 `12.5`・`1500`・`0.00000001`）。知らせの `amount`・`paidAmount` は、形（数字と小数点だけ・小数は8桁まで）を確かめてから渡す（形が違う時は、支払い済みにせず人が見る印を付ける。§2-1の消えない印も付ける）。その確かめを書き落としても、ほかの形（小数が9桁以上・`12.5.1`・`0x10`・`1e9`・`Infinity`・空・空白つき・全角の数字など）は、関数がエラーで止まり、比べません。この止まるところは消さない

§2-3の6で、`paidAmount` が `amount` 以上か、1% を超えて多いか（払いすぎ）を見る時に使います。

**Node.js**

```js
// 10 進の文字列の額を、浮動小数点を使わずに扱う（小数 8 桁にそろえた整数に直す）
// 数字と小数点だけ・小数 8 桁まで（例 12.5・1500）でない形は、ここでエラーで止まる（比べない）
const AMOUNT_FORM = /^[0-9]+(\.[0-9]{1,8})?$/;
const toUnits = (s) => {
  if (typeof s !== 'string' || !AMOUNT_FORM.test(s)) throw new Error('amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)');
  const [i, f = ''] = s.split('.');
  return BigInt(i + f.padEnd(8, '0'));
};

// 比べる（a が大きければ 1・同じなら 0・小さければ -1）
function cmpAmount(a, b) {
  const x = toUnits(a), y = toUnits(b);
  return x > y ? 1 : x < y ? -1 : 0;
}

// 払いすぎか（払われた額が、請求の額より 1% を超えて多い）
function isOverpaid(paidAmount, amount) {
  return toUnits(paidAmount) * 100n > toUnits(amount) * 101n;
}
// 例：cmpAmount(ev.paidAmount, ev.amount) >= 0 なら足りている。isOverpaid(ev.paidAmount, ev.amount) なら「払いすぎ」の印
```

**PHP**

```php
<?php
// 10 進の文字列の額を、浮動小数点を使わずに扱う（小数 8 桁にそろえた整数の文字列に直す。追加の部品は不要）
// 数字と小数点だけ・小数 8 桁まで（例 12.5・1500）でない形は、ここでエラーで止まる（比べない）
function cn_units(string $s): string {
    if (!preg_match('/^[0-9]+(\.[0-9]{1,8})?$/D', $s)) {
        throw new InvalidArgumentException('amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)');
    }
    $p = explode('.', $s, 2);
    return ltrim($p[0] . str_pad($p[1] ?? '', 8, '0'), '0') ?: '0';
}
function cn_times(string $digits, int $k): string {   // 整数の文字列 × 小さい整数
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

// 比べる（$a が大きければ 1・同じなら 0・小さければ -1）
function cmp_amount(string $a, string $b): int {
    return cn_cmp_units(cn_units($a), cn_units($b));
}

// 払いすぎか（払われた額が、請求の額より 1% を超えて多い）
function is_overpaid(string $paidAmount, string $amount): bool {
    return cn_cmp_units(cn_times(cn_units($paidAmount), 100), cn_times(cn_units($amount), 101)) > 0;
}
// 例：cmp_amount($ev['paidAmount'], $ev['amount']) >= 0 なら足りている。is_overpaid(...) なら「払いすぎ」の印
```

**Python**

```python
import re
from decimal import Decimal

# 数字と小数点だけ・小数 8 桁まで（例 12.5・1500）でない形は、ここでエラーで止まる（比べない）
def cn_amount(s):
    if not isinstance(s, str) or not re.fullmatch(r"[0-9]+(\.[0-9]{1,8})?", s):
        raise ValueError("amount must be digits and a decimal point only, up to 8 decimal places (for example 12.5 or 1500)")
    return Decimal(s)

# 10 進の文字列の額を、浮動小数点を使わずに比べる（a が大きければ 1・同じなら 0・小さければ -1）
def cmp_amount(a, b):
    x, y = cn_amount(a), cn_amount(b)
    return (x > y) - (x < y)

# 払いすぎか（払われた額が、請求の額より 1% を超えて多い）
def is_overpaid(paid_amount, amount):
    return cn_amount(paid_amount) * 100 > cn_amount(amount) * 101
# 例：cmp_amount(ev["paidAmount"], ev["amount"]) >= 0 なら足りている。is_overpaid(...) なら「払いすぎ」の印
```

## 5. 試し方

この順に試します。(1) と (2) は、お金がかかりません。

| 順 | すること | 確かめること | お金 |
|---|---|---|---|
| (1) | **試しの送り手**（§5-1）を、自分のサーバーに向けて走らせる | 7種類の知らせ・同じ知らせを2回・署名が違う知らせ、などを受けた時の動き | かからない |
| (2) | 本物のリンクを1本作ってブラウザーで開き、**Pay Now** を押す（払わない） | ChainNative から `receive.invoice.created` が自分のサーバーに届き、署名が合うこと | かからない |
| (3) | **本番の前に、店の最低額（既定は10 USD 相当）を1回払う** | ChainNative から `receive.invoice.processing`・`receive.invoice.settled` が届き、注文が支払い済みになること | 払ったお金は自分のウォレットに入ります（送金の手数料は掛かります） |

- (1) は AI が自分で走らせます。(2)・(3) は人が行います（ChainNative の画面と、ウォレットが必要です）
- **手元の (1) の試しには、本物の秘密を使わない**。試し用に作った64字の16進（例 `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` で作る）を、サーバーと送り手の両方に入れる。本物の秘密は本番のサーバーの設定にだけ入れ、AI の作業の環境に入れない
- (2)・(3) で知らせが届いたかは、**Server-side payment links** のページの **Sent notifications** でも見られます（結果の字が **Delivered**）
- (3) は省かない。ChainNative から本物の知らせが届くことは、(1) の送り手では確かめられません

### 5-1. 試しの送り手（Node.js）

自分の手元で動かす小さな code です。本物と同じ形の知らせ（欄11個・同じ順・同じ署名の作り方）を作り、**渡した知らせの秘密**（手元の試しでは、本物でなく、試し用に作った64字の16進）で署名して、**自分のサーバー**に送ります。ChainNative には何も送りません。秘密は画面に出しません。送る先は、`https://` の住所か、自分の手元の `http://localhost`・`http://127.0.0.1` だけです。

**用意**

1. 自分の注文の持ち方で、**試し用の注文を3つ**作る（3つとも同じ額・同じ通貨・未払い）。**注文 A＝払う注文**／**注文 B＝多めに払われる注文**（1% を超えて多い）／**注文 C＝払わない注文**。額は、店の最低額以上にする。**本物の注文番号を使わない**（送り手は「払い終わった」の知らせを送るので、その注文が支払い済みになります）
2. 自分のサーバーを、`CN_NOTIFY_SECRET`・`CN_STORE_ID` を入れて動かす（手元で動かす時は `http://localhost:…` でかまいません）。`CN_NOTIFY_SECRET` には、**本物の知らせの秘密でなく、試し用に作った64字の16進**を入れる（§5）
3. 下の code を `cn-test-sender.js` の名前で置き、同じ `CN_NOTIFY_SECRET`・`CN_STORE_ID` を入れて走らせる

```
node cn-test-sender.js <知らせを受ける URL> <注文 A> <注文 B> <注文 C> <額> <通貨>
例：node cn-test-sender.js http://localhost:3000/cn-notify TEST-A TEST-B TEST-C 12.5 USD
```

**送るものと、合格の形**

| 番 | 送るもの | 自分のサーバーの答え | 送った後の、自分の側の状態 | §6の項目 |
|---|---|---|---|---|
| 1-1〜1-3 | 払う注文（A）に created → processing → settled。`paidAmount` は、本物と同じく、通貨の最小の単位1つ分 `amount` より大きい | 3つとも2xx | **A が支払い済み**（settled の時にだけ変わる）。**「払いすぎ」の印は付かない** | 6 |
| 1-4〜1-8 | 払わない注文（C）に created・expired・partial・paidLate・invalid | 5つとも2xx | **C は支払い済みにならない**（partial・paidLate は人が見る印） | 9 |
| 1-9 | 払わない注文（C）に、**新しい `invoiceId`** の processing（`paidAmount`＝額）だけ（settled は送らない） | 2xx | **C は支払い済みにならない**（processing で支払い済みにしていないかが、終わりの状態で分かる） | 6 |
| 2 | 1-3の settled をもう一度（同じ `eventId`） | 2xx | A の処理は **1回だけ** | 8 |
| 3-1・3-2 | C の settled を、**1字違いの署名**で／**署名の見出しなし**で | **401（2xx ではない）** | C は変わらない | 7 |
| 4-1 | C に、一覧にない `type` | 2xx | C は変わらない | 9 |
| 4-2 | C の settled を、ほかの店の `storeId` で | 2xx | C は変わらない | 10 |
| 5 | A に、同じ `invoiceId`・settled より古い `occurredAt`・新しい `eventId` の processing | 2xx | A は支払い済みのまま | 11 |
| 6-1〜6-3 | C の settled で、`amount` と `paidAmount` が注文と違う額／`currency` が違う／`paidAmount` が `amount` より小さい | 3つとも2xx | C は支払い済みにならない（人が見る印） | 12 |
| 7 | A に、別の `eventId` の settled | 2xx | 二重に出荷・付与しない | 13 |
| 8 | 多めに払われる注文（B）の settled で、`paidAmount` が `amount` より1% を超えて大きい | 2xx | **B が支払い済み**＋「払いすぎ」の印 | 16 |
| 9 | A に、**別の `invoiceId`**・新しい `eventId` の settled（額は注文と同じ） | 2xx | A は支払い済みのまま・二重に出荷・付与しない・**人が見る印**（二重に払われた恐れ） | 13 |
| 10 | A に、5と同じ形の古い processing をもう一度（同じ `invoiceId`・settled より古い `occurredAt`・新しい `eventId`。最後に送る） | 2xx | A は支払い済みのまま（5の後には7が来るので、5だけでは隠れる） | 11 |

- 送り手は、答えの番号が上の形なら `OK`、違えば `NG` を1行ずつ出し、全部 `OK` なら終了の番号0で終わります（1つでも `NG` なら1）
- **送り手が出す `OK` は、返ってきた番号だけを見た結果です**。「送った後の、自分の側の状態」は、送り手からは見えません。走らせた後に、自分の注文の持ち方（表・ファイル）を読んで、上の表のとおりかを点検します
- 6-3と8の額は、桁の数を変えてあります（字の順で比べる code は、ここで落ちます）
- もう一度走らせる時は、新しい試し用の注文を3つ作るか、試し用の注文を元（未払い・印なし）に戻してから（人が見る印・「払いすぎ」の印・消えない印も外す。印を外すのは試し用の注文だけ）

```js
// ChainNative 試しの送り手（Node.js 18 以上。追加の部品は不要）
// 本物と同じ形の知らせを作り、自分の知らせの秘密で署名して、自分のサーバーに送る。ChainNative には何も送らない。
//
// 使い方：
//   node cn-test-sender.js <知らせを受ける URL> <注文 A> <注文 B> <注文 C> <額> <通貨>
//   例：node cn-test-sender.js http://localhost:3000/cn-notify TEST-A TEST-B TEST-C 12.5 USD
//   注文 A＝払う注文／注文 B＝多めに払われる注文（1% を超えて多い）／注文 C＝払わない注文（3 つとも同じ額・同じ通貨）
// 環境変数：CN_NOTIFY_SECRET（知らせの秘密）・CN_STORE_ID（Store Id）＝自分のサーバーと同じ値
// 手元の試しでは、本物の知らせの秘密でなく、試し用に作った 64 字の 16 進を、自分のサーバーとこの送り手の両方に入れる。
// 注文番号は、試し用に作った注文の物だけを使う（本物の注文番号を渡すと、その注文が支払い済みになる）。
const crypto = require('node:crypto');

const [url, ordA, ordB, ordC, amt, cur] = process.argv.slice(2);
const SECRET_HEX = process.env.CN_NOTIFY_SECRET ?? '';
const STORE_ID = process.env.CN_STORE_ID ?? '';

function stop(text) { console.error(text); process.exit(2); }
if (!url || !ordA || !ordB || !ordC || !amt || !cur) {
  stop('usage: node cn-test-sender.js <notify URL> <order A: paid exactly> <order B: overpaid> <order C: not paid> <amount> <currency>');
}
// 知らせの秘密が正しく入っていない時は、ここで止まる（空の鍵で署名しない）
if (!/^[0-9a-f]{64}$/.test(SECRET_HEX)) stop('CN_NOTIFY_SECRET must be the 64-character hex notification secret (no quotes, no spaces)');
if (!STORE_ID) stop('CN_STORE_ID is not set');
// 送るのは https:// か、この機械（http://localhost・http://127.0.0.1）だけ（署名つきの「払い終わった」を、ネットワークの上に平文で送らない）
let target = null;
try { target = new URL(url); } catch (e) { stop('notify URL: not a URL'); }
if (!(target.protocol === 'https:' || (target.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(target.hostname)))) {
  stop('notify URL: https://, or http://localhost / http://127.0.0.1 only');
}
if (new Set([ordA, ordB, ordC]).size !== 3) stop('the three test order numbers must be different');
if (![ordA, ordB, ordC].every((o) => /^[A-Za-z0-9._-]{1,64}$/.test(o))) stop('order numbers: letters, digits and . _ - only, 1 to 64 characters');
if (!/^(0|[1-9][0-9]{0,9})(\.[0-9]{0,7}[1-9])?$/.test(amt) || Number(amt) <= 0) stop('amount: the same form as amt in the link (for example 12.5 or 1500)');
if (!/^[A-Z]{3,5}$/.test(cur)) stop('currency: 3 to 5 capital letters (for example USD)');
const KEY = Buffer.from(SECRET_HEX, 'hex'); // 32 バイト

// type ごとの status（本物の知らせと同じ組）
const STATUS = {
  'receive.invoice.created': 'New',
  'receive.invoice.processing': 'Processing',
  'receive.invoice.settled': 'Settled',
  'receive.invoice.expired': 'Expired',
  'receive.invoice.partial': 'Expired',
  'receive.invoice.paidLate': 'Expired',
  'receive.invoice.invalid': 'Invalid',
};
const newEventId = () => 'cnre_' + crypto.randomBytes(16).toString('hex');
const newInvoiceId = () => 'TEST' + crypto.randomBytes(9).toString('hex');
const intLen = amt.split('.')[0].length;
const partOf = (a) => (Number(a) > 1 ? '1' : '0.00000001'); // 請求額より小さい額
const lessThan = (a) => (intLen >= 2 ? '9' : partOf(a));     // 請求額より小さい額（桁が少ない。字の順で比べると大きく見える）
const moreThan = (a) => '1' + a;                             // 請求額より大きい額（桁が多い。字の順で比べると小さく見えることがある）
const OTHER_CUR = cur === 'USD' ? 'EUR' : 'USD';
// 通貨の最小の単位を 1 つ足した額（本物の知らせでは、ちょうど払われた時でも、この位 大きく出ることがある）
function oneUnitMore(a) {
  let digits = 2;
  try { digits = new Intl.NumberFormat('en', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits; } catch (e) { /* 知らない通貨は 2 桁 */ }
  const [i, f = ''] = a.split('.');
  const sum = (BigInt(i + f.padEnd(8, '0')) + 10n ** BigInt(8 - Math.min(digits, 8))).toString().padStart(9, '0');
  const frac = sum.slice(-8).replace(/0+$/, '');
  return sum.slice(0, -8) + (frac ? '.' + frac : '');
}
let clock = Math.floor(Date.now() / 1000) - 600;

// 本文：欄 11 個・この順・空白なし（本物と同じ）。送る時刻 deliveredAt だけ、送るたびに入れ直す
function makeEvent(type, ord, invoiceId, paidAmount, over = {}) {
  clock += 10;
  return { eventId: newEventId(), type, deliveredAt: 0, occurredAt: clock, storeId: STORE_ID,
    merchantOrderId: ord, invoiceId, status: STATUS[type] ?? 'New', amount: amt, currency: cur, paidAmount, ...over };
}

async function send(ev, { breakSignature = false, noSignature = false } = {}) {
  ev.deliveredAt = Math.floor(Date.now() / 1000);
  const body = Buffer.from(JSON.stringify(ev), 'utf8');
  let sig = 'sha256=' + crypto.createHmac('sha256', KEY).update(body).digest('hex');
  if (breakSignature) sig = sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0'); // 最後の 1 字を変える
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: noSignature ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'ChainNative-Sig': sig },
      body,
      redirect: 'manual', // 本物も転送（3xx）を追いかけない
      signal: AbortSignal.timeout(30000),
    });
    return res.status;
  } catch (e) {
    return 0; // つながらない・時間切れ
  }
}

let failed = 0;
function report(name, status, ok, want) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'OK  ' : 'NG  '} ${name} -> HTTP ${status || 'no answer'} (expected ${want})`);
}
const is2xx = (s) => s >= 200 && s < 300;

(async () => {
  console.log(`sending test notifications to ${url} (store ${STORE_ID}, ${amt} ${cur})`);
  const expect2xx = async (name, ev) => { const s = await send(ev); report(name, s, is2xx(s), '2xx'); };
  const expectRefused = async (name, ev, how) => { const s = await send(ev, how); report(name, s, s !== 0 && !is2xx(s), '401 (not 2xx)'); };

  // 1. 7 種類を全部送る
  const invA = newInvoiceId();
  // 注文 A は、最小の単位 1 つ分 多く払われた形（1% 以内＝払いすぎの印は付かない。1% を超える小さい額の時は、ちょうどの額）
  const units = (x) => { const [i, f = ''] = x.split('.'); return BigInt(i + f.padEnd(8, '0')); };
  const paidA = units(oneUnitMore(amt)) * 100n > units(amt) * 101n ? amt : oneUnitMore(amt);
  const processingA = makeEvent('receive.invoice.processing', ordA, invA, paidA);
  const settledA = makeEvent('receive.invoice.settled', ordA, invA, paidA);
  await expect2xx('1-1 created    (order A)', makeEvent('receive.invoice.created', ordA, invA, '0', { occurredAt: processingA.occurredAt - 5 }));
  await expect2xx('1-2 processing (order A)', processingA);
  await expect2xx('1-3 settled    (order A)', settledA);
  await expect2xx('1-4 created    (order C)', makeEvent('receive.invoice.created', ordC, newInvoiceId(), '0'));
  await expect2xx('1-5 expired    (order C)', makeEvent('receive.invoice.expired', ordC, newInvoiceId(), '0'));
  await expect2xx('1-6 partial    (order C)', makeEvent('receive.invoice.partial', ordC, newInvoiceId(), partOf(amt)));
  await expect2xx('1-7 paidLate   (order C)', makeEvent('receive.invoice.paidLate', ordC, newInvoiceId(), amt));
  await expect2xx('1-8 invalid    (order C)', makeEvent('receive.invoice.invalid', ordC, newInvoiceId(), amt));
  // 払わない注文 C に、processing だけ（settled は送らない。C は支払い済みにならないこと）
  await expect2xx('1-9 processing only, never settled (order C)', makeEvent('receive.invoice.processing', ordC, newInvoiceId(), amt));

  // 2. 同じ知らせを 2 回送る（同じ eventId）
  await expect2xx('2   settled again, same eventId (order A)', settledA);

  // 3. 署名が違う知らせ・署名の見出しがない知らせ（注文 C の「払い終わった」。断られること）
  await expectRefused('3-1 settled, wrong signature (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt), { breakSignature: true });
  await expectRefused('3-2 settled, no signature header (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt), { noSignature: true });

  // 4. 一覧にない type・ほかの店の storeId（2xx を返し、何も変えないこと）
  await expect2xx('4-1 unknown type (order C)', makeEvent('receive.invoice.somethingNew', ordC, newInvoiceId(), amt));
  await expect2xx('4-2 settled, another storeId (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt, { storeId: STORE_ID + 'X' }));

  // 5. 順番の入れ替わり：払い終わった後に、それより古い processing が届く（注文 A は支払い済みのまま）
  await expect2xx('5   older processing after settled (order A)', makeEvent('receive.invoice.processing', ordA, invA, amt, { occurredAt: processingA.occurredAt }));

  // 6. 額が合わない settled（注文 C は支払い済みにならないこと）
  await expect2xx('6-1 settled, another amount (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), moreThan(amt), { amount: moreThan(amt) }));
  await expect2xx('6-2 settled, another currency (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), amt, { currency: OTHER_CUR }));
  await expect2xx('6-3 settled, paid less than amount (order C)', makeEvent('receive.invoice.settled', ordC, newInvoiceId(), lessThan(amt)));

  // 7. 支払い済みの注文に、別の eventId の settled がもう一度（二重に出荷・付与しないこと）
  await expect2xx('7   settled again, new eventId (order A)', makeEvent('receive.invoice.settled', ordA, invA, amt));

  // 8. 1% を超えて多く払われた settled（注文 B は支払い済みになり、払いすぎの印が付くこと）
  await expect2xx('8   settled, paid more than amount (order B)', makeEvent('receive.invoice.settled', ordB, newInvoiceId(), moreThan(amt)));

  // 9. 支払い済みの注文に、別の invoiceId の settled（二重に出荷・付与せず、人が見る印が付くこと）
  await expect2xx('9   settled, another invoiceId (order A)', makeEvent('receive.invoice.settled', ordA, newInvoiceId(), amt));

  // 10. 最後に、5 と同じ形の古い processing をもう一度（7 の後なので隠れない。注文 A は支払い済みのまま）
  await expect2xx('10  older processing again, at the end (order A)', makeEvent('receive.invoice.processing', ordA, invA, amt, { occurredAt: processingA.occurredAt }));

  console.log('');
  console.log('now check on your side:');
  console.log(`  - order ${ordA}: paid, fulfilled only once, NOT marked as overpaid (it was paid ${paidA} for ${amt}), and flagged for a person to look at after line 9 (a settled notification with another invoiceId)`);
  console.log(`  - order ${ordB}: paid, and marked as overpaid for a person to look at (more than 1% over)`);
  console.log(`  - order ${ordC}: NOT paid (also after line 1-9: processing alone must not mark it paid)`);
  console.log('  - a signature test, an unknown type and another storeId changed nothing');
  console.log(failed === 0 ? 'answers: all as expected' : `answers: ${failed} not as expected`);
  process.exit(failed === 0 ? 0 : 1);
})();
```

## 6. 最後の確かめ

つなぐ作業が終わったら、次の点検を行ってください。

### 決まり

- code を読んだだけで「合格」にしないでください。実際に動かし、出た結果を証拠として示してください
- 落ちた項目は直し、その項目をもう一度動かしてください
- 試せなかった項目は「未確認」と書いてください。合格にしないでください
- 証拠に、秘密の値そのものを書かないでください（「見つからなかった」「64字の16進だった」のように書く）
- 6〜13番と16番は、§5-1の「試しの送り手」を使います。本物の注文ではなく、試し用の注文を3つ（払う注文 A・多めに払われる注文 B・払わない注文 C）作って使ってください（12番の証拠だけ、未払いの試し用の注文をもう1つ＝注文 D を使います）
- 試しの送り手が出す `OK` は、返ってきた番号だけを見た結果です。注文の記録の前と後は、自分で読んで証拠にしてください

### 点検すること

**秘密**

1. リンクの秘密と知らせの秘密が、サーバーの設定（環境変数など）にだけある。配る HTML・ブラウザーに届く JavaScript・リポジトリ・ログに出ていない
   証拠：値でなく**形**（64字の16進が続くもの。例 `[0-9a-fA-F]{64}` の形）で、配るファイルとリポジトリの全部を探した結果（探すために本物の値を読まない。当たったファイルの名前だけを出し、当たったものが試し用の作り物の値であることを見る）
2. 秘密が正しく入っていない時に止まる
   - 設定は書き換えない。**本番でない所で、その1回の起動だけ**、`CN_LINK_SECRET` を空の値にして、リンクを作るところを起こし（例 `CN_LINK_SECRET= node …`）、リンクを作る → 計算をせずに止まる（リンクが出ない）
   - 同じように、その1回の起動だけ `CN_NOTIFY_SECRET` を空の値にして、知らせを受けるところを起こす → 起動の時に止まるか、知らせに500を返す。**200を返さない**
   証拠：走らせた命令（設定を書き換えていないこと・本番でないこと）と、出たエラーの文と、返った番号

**リンク**

3. §2-1の確かめ用の見本の値を入れると、`sig` が `b50f38cf5eb56c892b6b89f4a0f90fd89a789e2450b7891569508d232c11517f` になる
   証拠：自分の code が出した `sig`
4. 試し用の注文でリンクを作ると、`ord`・`amt`・`cur` が、自分の注文の記録と1字も違わない。`amt` は決まりどおりの書き方になる
   - 額10.50の注文 → `amt=10.5`／額10.00の注文 → `amt=10`／額0.5の注文 → `amt=0.5`（0.5は書き方だけの確かめです。店の最低額より小さいので、このリンクでは払えません）
   - `exp` は今から60分以内。欄は8つだけ。リンクは `CN_PAY_BASE` の住所で始まる
   証拠：作ったリンク（`sig` は伏せてよい）と、注文の記録
5. 同じ注文でリンクを2回作ると、`ord` と `amt` は同じで、`n` は違う。ページを開き直すたびに注文番号を変えていない（請求の期限が切れた後・無効になった後に作り直すリンクも、同じ注文番号）
   証拠：2回分の `ord`・`amt`・`n`

**知らせ（試しの送り手を使う）**

6. 払う注文に、署名が正しい `receive.invoice.settled`（額・通貨が注文と合い、`paidAmount` が `amount` と同じか、通貨の最小の単位1つ分大きいもの）が届くと、2xx が返り、注文が支払い済みになる。「払いすぎ」の印は付かない。`created`・`processing` の時点では、支払い済みにならない。processing だけが届いた注文は、支払い済みにならない（証拠に、送り手の1-9の行と、払わない注文 C の記録）
7. 署名が違う知らせ・`ChainNative-Sig` の見出しがない知らせには、401が返り、注文は変わらない
8. 同じ `eventId` の知らせが2回届くと、2回とも2xx が返り、処理は1回だけ（支払い済みの処理・出荷・付与が2回走らない）
9. 払わない注文に `created`・`expired`・`partial`・`paidLate`・`invalid` が届いても、どれも2xx が返り、落ちず、支払い済みにならない
   - 一覧にない `type`（例 `receive.invoice.somethingNew`）が届いても、2xx が返り、何も変わらない
10. `storeId` が自分の店でない知らせには、2xx が返り、注文は変わらない
11. 順番が入れ替わっても戻らない：払う注文に `settled` が届いた後で、同じ `invoiceId`・それより古い `occurredAt`・新しい `eventId` の `processing` が届いても、注文は支払い済みのまま（送り手の5と10）
   証拠（6〜11）：送り手が出した行（`OK`／`NG`）と、注文の記録の前と後

**注文**

12. `settled` でも、額が合わなければ支払い済みにしない：払わない注文に、`amount` と `paidAmount` が注文の額と違う `settled`・`currency` が違う `settled`・`paidAmount` が `amount` より小さい `settled` が届くと、どれも2xx は返るが、注文は支払い済みにならず、人が見る印が付く。この注文（お金が動いた恐れの印がある注文）で、もう一度リンクを作ろうとしても、新しいリンクは出ない
    証拠：送り手の6-1〜6-3の行と、注文の記録。送り手を走らせた後に、払わない注文でリンクを作る操作をした時の結果（新しいリンクが出ないこと）。注文 C には1-6・1-7（partial・paidLate）で先に消えない印が付くので、**通らない settled だけで**印が付くことは、C では見分けられません。partial・paidLate を受けていない未払いの試し用の注文（注文 D）を1つ作り、6-3と同じ形の settled（署名が正しく、`paidAmount` が `amount` より小さいもの）を1通だけ送って、D が支払い済みにならず、印が付き、新しいリンクが出ないことも見る（送り手の code は変えない。送り手と同じ署名の作り方で1通を送る小さな試しを、手元で書いてよい）
13. 支払い済みの注文に、別の `eventId` の `settled` がもう一度届いても、二重に出荷・付与をしない。別の `invoiceId` の `settled` が届いた時は、二重に出荷・付与をせず、人が見る印が付く
    証拠：送り手の7・9の行と、注文の記録
14. 顧客が Redirect URL のページに戻っただけでは、支払い済みにしない。商品も渡さない
    証拠：未払いの試し用の注文で、Redirect URL のページの住所を直接開いた時の動き

**サーバー**

15. 動かしている言語の版が、サポート中である（見本が動く最低の版ではなく、今直しが出ている版）
    証拠：動かして出した版の番号と、その版のサポートの期限（言語の公式サイトのサポート期間のページで見る）。外へつなげない時は開発者に聞き、分からなければ「未確認」と書く

**払いすぎ**

16. 1% を超えて多く払われた `settled`（`paidAmount` × 100＞ `amount` × 101）が届くと、注文が支払い済みになり、「払いすぎ」の印が付く（人が差額を見る）
    証拠：送り手の8の行と、多めに払われる注文の記録の前と後

### 最後に出すもの

次の形の表を出してください（16行）。

| 番号 | 見たこと | 結果（合格・不合格・未確認） | 証拠 |
|---|---|---|---|

表の下に、次の3行を必ず書いてください。AI にはできない確かめです。

- 人が行う確かめ1：§5の (2)。本物のリンクを開いて **Pay Now** を押す。`receive.invoice.created` が届き、2xx を返したことを、**Server-side payment links** のページの **Sent notifications** で見る。同じ注文でもう一度開くと、同じ請求が開く。（済み・まだ）
- 人が行う確かめ2：§5の (3)。本番の前に、店の最低額を1回払い、`receive.invoice.settled` が届いて注文が支払い済みになるところまで通す。お金は自分のウォレットに入る。（済み・まだ）
- Embedded Checkout を使う場合：ChainNative が有効にし、サイトを登録済みか。（済み・まだ・使わない）

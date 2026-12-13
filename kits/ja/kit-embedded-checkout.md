# ChainNative 導入キット：Embedded Checkout

> 第2版（2026-12）。

## このファイルの使い方

**店の開発者の方へ**：このファイルを、そのまま自分の AI（Claude Code など）に渡してください。AI が、あなたのサイトのページに、ChainNative の支払いの画面を入れます（ページの上に重ねて開く形か、ページの中に置く形）。渡す前に §1の用意を済ませてください。

**先に Hosted Checkout を1つ作ってください**（Fixed・Top-up・Server-side payment link のどれでも。§1-1の3）。Embedded Checkout は、その Hosted Checkout の支払いの画面を、自分のページを離れずに開く形です。

このファイルが扱う形は2つです。

| 形 | 付け方 | 押した後 |
|---|---|---|
| ページの上に重ねて開く形 | ボタンに `data-cn-mode="modal"` | ページを移らずに、支払いの画面が重ねて開く |
| ページの中に置く形 | ボタンでない要素（例 `<div>`）に `data-cn-mode="embed"` | その場所に支払いの画面が開く |

- 支払いの画面へページごと移るボタンは「Hosted Checkout の導入キット」、注文ごとに額が変わる支払いのリンクを自分のサーバーで作るところは「Server-side payment link の導入キット」です

**このファイルを渡された AI へ**：次の6つを守って作業してください。

1. **このファイルだけで作業する**。ChainNative の API は呼びません（API の鍵はありません）。ほかの資料を探しに行く必要はありません
2. **分からない値は推測しない**。§1-3のことは、開発者に聞いてから書く。貼る HTML・Checkout ID・`<script>` の行は、開発者が店の画面から写したものをそのまま使う
3. **このファイルにない属性・動きを作らない**。属性は §2-4の9つだけ、ページに届く知らせは §2-5の4つだけです
4. **決まった額（Fixed）・顧客が入れる額（Top-up）には、秘密も自分のサーバーの作業も必要ありません**。秘密をページに入れる作りにしない。注文ごとに額が変わる支払い（Server-side payment link）を払ってもらう時は、先に「Server-side payment link の導入キット」でリンクを作るところを済ませる（§2-7）
5. **見本にない作りのサイトでは、見本を元に書き直してよい**。ただし §3の決まりは変えない。書き直した後は、必ず §6を通す
6. **書いた後に、§5の順で試し、§6「最後の確かめ」を行う**。code を読んだだけで合格にせず、動かして証拠を出す

## 1. 前提（始める前に必要なもの）

### 1-1. 店の側で済ませておくこと

1. **店にウォレットがつながっていること**
2. **お店の Embedded Checkout が有効で、支払いの画面を出すサイトが登録されていること**。有効にするのも、サイトを登録するのも ChainNative です（店の画面ではできません）
   - 申し込み方：店の画面の **Support Inquiry** から、「Embedded Checkout を使いたい」と、サイトの住所を添えて送る
   - 住所は `https://` で始まるサイトの名前（例 `https://shop.example.com`）。`https://` とサイトの名前（と、必要な時はポート）だけで、`/` の後ろの道・`?` の後ろは入れない。**5つまで**。`http://` のサイトは登録できない
   - 登録してから効くまで、1分ほどかかることがあります
   - Embedded Checkout（重ねて開く形も、ページの中に置く形も）は Basic プランに含まれます（追加の料金はありません）
3. **Hosted Checkout を1つ作る**：左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout**。**Amount Type** は **Fixed**（決まった額）か **Top-up (customer chooses the amount)**（顧客が額を入れる）。**Redirect URL** に、払い終えた顧客が戻る自分のサイトのページを入れる
   - 注文ごとに額が変わる支払い（Server-side payment link）を払ってもらう時は、**Amount Type** を **Server-side payment link (your server sets the amount)** にして作る（§2-7）
   - 通貨は、店の通貨（**Default currency**）に固定です。Amount Type は後から変えられません
   - 商品・額が違うものを売る時は、それぞれ Hosted Checkout を作ります
4. **支払いの画面を入れるページのサイトは、その Hosted Checkout の Redirect URL のサイトと同じにする**（違うと、支払いを始められません）

### 1-2. ページに入れる値

| 値 | どこで見るか |
|---|---|
| `<script>` の行（ボタンの部品） | 一覧の、使う行の **Snippet** の画面。画面の HTML の1つ目の部分（`<script src="…/hosted-checkout.js"></script>`）を、そのまま写す |
| Checkout ID | 同じ画面の HTML の `data-checkout-id="…"` の値 |

- Server-side payment link の Hosted Checkout には **Snippet** がありません。**How to create a payment link** の画面から写します（§2-7）
- 重ねて開く形：一覧の、使う行の右の **Snippet** を押し、画面 **Installation Snippet** の **Copy** で写した HTML。**全部そのまま**使います
- 重ねて開く形にする時は、画面の切り替えで **Window on your site** を選んでから **Copy** を押す（切り替えは、Embedded Checkout が有効な店にだけ出ます）。今までのボタンに、自分で `data-cn-mode="modal"` を足しても同じです
- ページの中に置く形の1行は、店の画面からは写せません。§4の見本の形で、自分で書きます
- 秘密はありません（Fixed・Top-up）

### 1-3. AI が、書く前に開発者に聞くこと

1. サイトの作り（そのままの HTML・テンプレート・WordPress・React など）と、支払いの画面を入れるページ・その中の場所
2. Fixed か Top-up か。開発者が写した `<script>` の行と Checkout ID（重ねて開く形は、写した Snippet の HTML）
3. 重ねて開く形か、ページの中に置く形か。§1-1の2が済んでいるか
4. 店の通貨（**Default currency**）。Top-up の額の欄のそばに、単位として書きます
5. 払い終えた後の動き。何もしなければ、3秒後に Redirect URL のページへ自動で移ります（§2-5）
6. サイトが CSP（Content-Security-Policy）を出しているか。出しているなら、どこで出しているか（`_headers`・`<meta>`・サーバーの設定など）（§2-6）
7. ページの字が、払った後に自動で渡す・足すことを約束していないか。していれば、§3-1の2を開発者に伝える

## 2. やることの順番

**ボタンの部品の `<script>` を1回置く → ボタン（重ねて開く形）か、支払いの画面を入れる要素（ページの中に置く形）を置く →（Top-up の時）額の欄を置く → 払い終えた後の動きを決める**、の順です。書いた後に、§5の順で試します。

### 2-1. ボタンの部品を置く

- §1-2の `<script>` の行を、ページに **1回だけ**置く（`<head>` の中など）。同じページに、もう Hosted Checkout の Snippet が貼ってあれば、足さない

### 2-2. ボタン（重ねて開く形）・支払いの画面を入れる要素（ページの中に置く形）を置く

**重ねて開く形**

- 同じページにボタンを2つ以上置く時は、ボタンの字か、そばの字で、何の支払いかが分かるようにする（額を書く時は、店の画面の **Amount** と合わせる）
- ボタンの `data-checkout-id` の値は、写したまま使う。ボタンの字（`Pay Now`）は変えてかまいません
- 店の画面で商品名・額・Redirect URL を後から変えても、貼ったボタンは貼り直さなくて動きます（次の支払いから新しい設定）
- ボタンに `data-cn-mode="modal"`（小文字）が付いていると、押した時に、ページを移らず、ページの上に支払いの画面が重ねて開きます（PC は幅最大480px・高さ最大720px。スマホは画面いっぱい）
- 閉じ方は、× を押す・Esc キー・ブラウザーの「戻る」。支払いは一度に1つです（開いている間に別のボタンを押すと、ボタンの下に `Another payment is in progress.` と出ます）
- **ChainNative が登録していないサイトでは、重ねて開かず、ページごと移ります**（ボタンは動きます）

**ページの中に置く形**

- ボタンでない要素（例 `<div>`）に、`data-checkout-id` と `data-cn-mode="embed"` を付けて、支払いの画面を出したい場所に置く

```html
<div data-checkout-id="ここに Checkout ID" data-cn-mode="embed"></div>
```

- **見え方**：その場所に `Pay` のボタンが1つ出ます。**要素の中に書いてあったものは消えます**（残したいものは、要素の外に書く）。押すと、その場所に支払いの画面が開きます（高さ640px。閉じる × はありません。15秒たっても開かなかった時の断りにだけ × が出て、押すと `Pay` に戻ります）
- 置いた場所の幅が320px より狭い時・画面の高さが420px より低い時は、その場所でなく、ページの上に重ねて開きます
- `<button>`・`<a>`・`<input>` に `data-cn-mode="embed"` を付けた時は、ページの上に重ねて開きます（ページの中には入りません）
- **要素を自分の CSS・JavaScript で指す時は、自分で付けた `id`・`class` を使う**（ボタンの部品が読み込まれると、要素の `data-checkout-id` は外れます）。中に出る `Pay` には空の `data-checkout-id` が付くので、自分の CSS・JavaScript は `[data-checkout-id]` で選ばない
- 押している間、ボタンは `Processing...` になります。支払いは一度に1つです（開いている間に別のボタンを押すと、開いている方は閉じて、新しい方が開きます）

### 2-3. Top-up の時：額の欄を置く

- 重ねて開く形：写した Snippet には、額を入れる欄（`<input>`）と、ボタンの `data-amount-input`（その欄の CSS の選び方）が付いています。押した時、その欄の値が額として送られます。欄の `id` と、ボタンの属性は変えない
- ページの中に置く形：額を入れる欄（`<input>`）を置き、要素に `data-amount-input`（その欄の CSS の選び方。例 `#amount`）を付ける。押した時、その欄の値が額として送られます
- 欄のそばに、**通貨の単位（例「USD」）を書く**（欄の薄い字は、顧客が打ち始めると消えます）。欄の見出し（`<label>`）は足してかまいません
- 額が店の最低額（既定は10 USD 相当）より小さい時・空の時は、支払いは始まらず、ボタンの下に断りの文が出ます（§2-6）。ボタンはもう一度押せます。空の時も、ChainNative への問い合わせは1回送られ、その答えの文が出ます

### 2-4. 属性の一覧（この9つだけ）

| 属性 | 値 | 意味 |
|---|---|---|
| `data-checkout-id` | Checkout ID | 必須。空なら何も起きない |
| `data-cn-mode` | `embed`（ページの中）・`modal`（ページの上に重ねて開く）の2つだけ | ない時は、支払いの画面へページごと移る。`Embed` のように大文字を混ぜた値・空・ほかの値は、付けないのと同じ |
| `data-amount-input` | 額の入力欄の CSS の選び方（例 `#amount`） | Top-up の時。押した時、その欄の値を額として送る |
| `data-cn-link` | 署名つきのリンク | Server-side payment link の時だけ（§2-7） |
| `data-cn-size` | `s`・`l`（書かなければ中） | ボタン（ページの中に置く形は `Pay` のボタン）の大きさ |
| `data-cn-theme` | `dark`・`light`（書かなければ赤） | 色 |
| `data-cn-shape` | `pill`（書かなければ角丸） | 形 |
| `data-cn-width` | `full`（書かなければ自動） | 幅いっぱい |
| `data-style` | `none` | ChainNative の見た目を一切当てない（ボタン・額の欄・断りの文。自分のサイトの CSS が効く） |

- **額や注文番号を、属性に入れることはできません**。Fixed の額は Hosted Checkout に登録した額、Top-up は `data-amount-input` の欄の額です
- 枠の中の支払いの画面は ChainNative の画面です。自分のサイトの CSS は効きません

### 2-5. 払い終えた後の動きと、ページに届く知らせ

- **ページの中に置く形**：払い終えると、枠の下に `Payment complete`・`Returning in 3 s` と、ボタン `Stay`・`Return now` が出ます。3秒たつと、その Hosted Checkout の今の **Redirect URL** のページへ自動で移ります（`Return now`＝すぐ移る／`Stay`＝今のページに残る）
- **重ねて開く形**：重ねて開いた支払いの画面の下に `Payment complete`・`Returning in 3 s` と、ボタン `Stay`・`Return now` が出ます。3秒たつと Redirect URL のページへ自動で移ります（`Return now`＝すぐ移る／`Stay`＝重ねて開いた画面を閉じて今のページに残る）
- ページの JavaScript で、次の4つの知らせを受けられます。知らせは、`data-cn-mode` を付けたボタン・要素に届き、親の要素へも伝わります。中身は、知らせの `detail` に入っています

| 知らせ | `detail` の中身 | いつ |
|---|---|---|
| `cn-checkout:opened` | `checkoutId`・`orderId`・`mode` | 枠の中に支払いの画面が出た時（枠が出ただけでは届きません。15秒出なければ `cn-checkout:error`） |
| `cn-checkout:completed` | `checkoutId`・`orderId`・`status`（`processing`／`settled`） | 払い終えた時。`preventDefault()` すると、ページは Redirect URL へ移りません（枠の下は `Payment complete` だけになります） |
| `cn-checkout:closed` | `checkoutId`・`orderId`・`completed` | 閉じた時 |
| `cn-checkout:error` | `checkoutId`・`orderId`・`reason`（`timeout`／`frame-blocked`） | 開けなかった時（1回だけ） |

- **この知らせと、Redirect URL のページに戻ったことは、支払いの証拠にしない**（§3-1の1）
- 支払いが済んだかは、店の画面の **Payments** › **Hosted Checkout** › **View Orders** で見ます（**Status** が `PAID`＝払い終わった）。最後の確かめは、その行の **Invoice** の請求の詳細で

### 2-6. 重ねて開かない時・ページの中で開かない時・断りの文・CSP

| 起きること | 原因 | すること |
|---|---|---|
| `Pay` を押すと、ページの中でなく、支払いの画面へ**ページごと移る** | ①ChainNative がまだ有効にしていない・そのサイトを登録していない ②登録したサイトと別の住所で開いている（`www` の有無・`http://` と `https://`・ポートの違いも別のサイト）③`data-cn-mode` の値が `embed` でない ④登録の直後（1分ほど待つ） | ①は §1-1の2の申し込み。ブラウザーの開発者の画面（console）に `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` と出ます |
| 重ねて開く形なのに、支払いの画面へ**ページごと移る** | ①ChainNative がまだ有効にしていない・そのサイトを登録していない ②登録したサイトと別の住所で開いている（`www` の有無・`http://` と `https://`・ポートの違いも別のサイト）③`data-cn-mode` の値が `modal` でない ④登録の直後（1分ほど待つ） | ①は §1-1の2の申し込み。ブラウザーの開発者の画面（console）に `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` と出ます |
| ボタンの下に `Origin is not allowed for this checkout` | 要素を置いたページのサイトが、Redirect URL のサイトと違う／Checkout ID の誤り | 同じサイトのページに置くか、店の画面で Redirect URL を直す。Checkout ID を画面の値と見比べる |
| ボタンの下に `Checkout is not active` | その Hosted Checkout が止めてある（Deactivate。元に戻せません） | 新しく作り、Checkout ID を入れ替える |
| ボタンの下に `amount is required for a top-up checkout`／`amount must be greater than 0` | Top-up で額が空・0以下 | 額を入れて押し直してもらう |
| ボタンの下の文の後ろに ` Minimum amount is <額> <通貨>.` | 額が店の最低額より小さい | 最低額以上の額で押し直してもらう（Fixed の時は、店の画面で額を直す） |
| ボタンの下に `Too many requests, please try again later` | 押す回数が多すぎる | 少し待つ |
| ボタンの下に `Unable to start checkout. Please try again.` | 通信の失敗など | もう一度押す |
| 15秒たっても開かず、`The payment screen did not load.` と `Open the payment page` が出る | 枠が開けなかった | サイトの CSP を見る（下。frame を許していない） |
| `Pay` のボタンが出ない（要素が空のまま） | サイトの CSP が、ボタンの部品の script を止めている | CSP に script を許す（下） |
| ボタンを押しても何も起きない（ボタンが `Processing...` にならない） | サイトの CSP が、ボタンの部品の script を止めている | CSP に script を許す（下） |
| CSP を出しているサイトで、押すと `Unable to start checkout. Please try again.` | サイトの CSP が、通信を止めている | CSP に通信を許す（下） |

- 断りの文はボタンのすぐ下に出て、次に押すと消えます
- **サイトが CSP を出している時**は、`<script>` の行の住所（`/hosted-checkout.js` の前の部分。例 `https://checkout.chainnative.io`）を、script・frame・通信の3つに許す。**住所だけを許すのが簡単です**。道まで絞る時は次の3つで、通信は Checkout ID ごとに1本必要です（Hosted Checkout を足した・作り直した時は、CSP も直す）
  - script：`/hosted-checkout.js`
  - frame（ページの中の枠）：`/embed/o/` で始まる住所
  - 通信（fetch）：`/checkout/<Checkout ID>/invoice`
- ボタンの部品は、ページに `<style>` を2つ足します。`style-src` で許していないと、ボタンの見た目が当たらないことがあります（ボタンは動きます）

### 2-7. 注文ごとに額が変わる支払い（Server-side payment link）を、ページの中・重ねて開いた画面で払ってもらう時

- 先に「Server-side payment link の導入キット」で、自分のサーバーが署名つきのリンクを作るところと、支払いの知らせを受けるところを済ませる
- **ページの中に置く形**：ページを出す時に、自分のサーバーがその注文のために作った署名つきのリンクを、要素の `data-cn-link` に入れる（§4-3）。**注文ごとに要素を1つ**。押した時にリンクを取りに行く形はありません
- **重ねて開く形**：ボタンは、一覧の、**Type** が `Server-side link` の行の **How to create a payment link** の画面の下の段（見出し `Open in a window on your site (Embedded Checkout)`）の HTML を写す。`data-cn-link="YOUR_SIGNED_LINK"` の `YOUR_SIGNED_LINK` を、ページを出す時に、自分のサーバーがその注文のために作った署名つきのリンクに置き換える（§4-5）。**注文ごとにボタンを1つ**
- リンクは、HTML の属性の値として逃がして入れる（使っているテンプレートの逃がしでよい。`&` は `&amp;` になり、ブラウザーが元に戻します）
- ページを開いたままリンクの期限が過ぎると、そのリンクでは払えません。ページを出すたびに新しいリンクを作る
- リンクは1024バイト以下・`<script>` の行の住所＋`/pay/<その要素の Checkout ID>?` で始まるもの。合わない時は何も送られず、ボタンの下に `Unable to start checkout. Please try again.` と出ます
- 登録していないサイトでは、重ねて開かず、リンクのページ（「支払う」のページ）へページごと移ります
- この型の Hosted Checkout に、`data-cn-mode` のないボタンを置くと、押した時に `This checkout does not accept invoices from the button` と出ます
- この形では、秘密と自分のサーバーが必要です。秘密の扱いは Server-side payment link の導入キットの決まりのとおり
- サイトが CSP を出している時は、通信（fetch）に `/checkout/<Checkout ID>/receive-invoice` も許す（§2-6）

## 3. 守る決まり

### 3-1. つなぐ時の決まり

1. **`cn-checkout:completed` の知らせと、Redirect URL のページに戻ったことを、支払いの証拠にしない**。それだけで、品物・権利・残高を渡さない（どちらも、顧客の側で作れます）。画面の表示を変える・お礼を出す、に使う
2. **Fixed・Top-up のボタンは、だれが払ったかを自分の仕組みと自動では結びません**。支払いを見て、人が品物・権利を渡す形です。**自動で品物・権利を渡す仕組みが必要な時は、Server-side payment link を使う**（Server-side payment link の導入キット。支払いの知らせを自分のサーバーで受けて確かめる形）
3. **額・注文番号を属性に入れない**（読まれません）
4. **`data-cn-mode` の値は、小文字の `modal`（ボタンに付ける）か `embed`（ボタンでない要素に付ける）**
5. **置くページのサイト＝登録したサイト＝Redirect URL のサイト**。`www` の有無・`http://` と `https://`・ポートが違えば別のサイトです
6. **`<script>` の行は、1つのページに1回**
7. **秘密をページに入れない**。Fixed・Top-up に秘密はありません。Server-side payment link のリンクは自分のサーバーの中で作り、ページに出すのはできあがったリンクだけ
8. **要素の中に、残したいものを書かない**（消えます）
9. **`data-checkout-id` の値と `<script>` の行の住所を書き換えない**。写したもののまま使う

### 3-2. サーバーの守り

1. **言語と、サイトの仕組み（本体・部品）を、サポート中の版の最新に保つ**
2. **Fixed・Top-up の形では、自分のサイトに秘密もウォレットの鍵もありません**。ただし、ページを書き換えられると、支払いの画面を別のものに差し替えられます。サイトの管理の画面と、ページを置いている場所を守る

## 4. 見本の code

`https://checkout.chainnative.io`（本番）のところは、店の画面の **Snippet** の画面の `<script>` の行の住所（`/hosted-checkout.js` の前の部分）、`<Checkout ID>` のところは Checkout ID です。`<script>` の行は、画面から写したものをそのまま使います。

### 4-1. Fixed（決まった額）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<div data-checkout-id="<Checkout ID>" data-cn-mode="embed"></div>
```

### 4-2. Top-up（顧客が額を入れる）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<input type="text" inputmode="decimal" id="amount" placeholder="Amount (USD)" /> USD
<div data-checkout-id="<Checkout ID>" data-cn-mode="embed" data-amount-input="#amount"></div>
```

- `placeholder` と、欄のそばの単位（見本は `USD`）は、店の通貨に合わせる

### 4-3. Server-side payment link（§2-7。リンクは自分のサーバーが注文ごとに作る）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<div data-checkout-id="<Checkout ID>" data-cn-mode="embed" data-cn-link="YOUR_SIGNED_LINK"></div>
```

- `YOUR_SIGNED_LINK` を、自分のサーバーがその注文のために作った署名つきのリンクに置き換える

### 4-4. 重ねて開く（Fixed の例。Top-up も、ボタンに `data-cn-mode="modal"` を足す）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal">Pay Now</button>
```

### 4-5. Server-side payment link を重ねて開く形で（§2-7。リンクは自分のサーバーが注文ごとに作る）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal" data-cn-link="YOUR_SIGNED_LINK">Pay Now</button>
```

## 5. 試し方

この順に試します。(1) と (2) は、お金がかかりません。

| 順 | すること | 確かめること | お金 |
|---|---|---|---|
| (1) | AI が、§6の1〜11番（重ねて開く形は14番も。§2-7を使う時は13番も）を自分で点検する | ページの HTML が決まりどおりか | かからない |
| (2) | 人が、登録したサイトでページを開き、`Pay`（重ねて開く形はボタン）を押す（払わない） | その場所に支払いの画面が開くこと（重ねて開く形は、支払いの画面が重ねて開くこと）。Top-up は、最低額より小さい額で断りの文が出ること | かからない |
| (3) | **本番の前に、店の最低額（既定は10 USD 相当）を1回払う** | `Payment complete` が出て Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になること | 払ったお金は自分のウォレットに入ります（送金の手数料は掛かります） |

- (2)・(3) は、登録したサイト（`https://`）の上でしか確かめられません（手元の `localhost` は登録できません）

## 6. 最後の確かめ

つなぐ作業が終わったら、次の点検を行ってください。

### 決まり

- code を読んだだけで「合格」にしないでください。実際にできあがったページ（サーバーが返す HTML）を取り出し、出た結果を証拠として示してください。HTML だけのサイトは、手元で配ったものを証拠にしてかまいません
- 手元では、ボタンの部品（`hosted-checkout.js`）を読み込めないことがあります。その時、11番は、CSP の行と §2-6の住所を並べたものを証拠にします。確かめのために作った道具は、サイトに残さない
- 落ちた項目は直し、その項目をもう一度確かめてください
- 試せなかった項目は「未確認」と書いてください。合格にしないでください

### 点検すること

**置き方**（2・4・6番は、ページの中に置く形の時）

1. できあがったページに、`hosted-checkout.js` の `<script>` の行が **1回だけ**あり、住所が開発者の写したものと1字も違わない
   証拠：ページの HTML から抜き出した `<script>` の行と、その数
2. 支払いの画面を入れる要素が、ボタン（`<button>`・`<a>`・`<input>`）でない要素で、`data-checkout-id` と `data-cn-mode="embed"`（小文字）が付いている
   証拠：ページの HTML から抜き出した要素
3. `data-checkout-id` の値が、開発者の写した Checkout ID と1字も違わない
   証拠：2つの値
4. 要素の中が空である（消えて困るものを書いていない）
5. 属性が §2-4の9つの中のものだけで、額・注文番号を属性に入れていない
6. 要素を置いた場所の幅が320px 以上である
   証拠：顧客が使う一番狭い画面（例幅375px）でページを開いて測った幅（測れない時は「未確認」）。それより狭い画面でページの上に重ねて開く形に変わるのは決まった動きで、不合格にしない。ページに `<meta name="viewport">` がない時は、スマートフォンで約980px 幅に描かれます。375px の窓で測り、viewport があるかないかも書く

**Top-up の時**

7. `data-amount-input` の選び方が、ページに1つだけある額の欄を指している
   証拠：選び方と、ページの中でそれに当たる要素の数
8. 額の欄のそばに、通貨の単位が書いてある

**払い終えた後**

9. `cn-checkout:completed` を受けたところ・Redirect URL のページで、品物・権利・残高を自動で渡していない
   証拠：その知らせを受ける code と、Redirect URL のページの code の中身（なければ「ない」）
10. 要素を置くページのサイトと、Redirect URL のサイトが同じである（`https://`・名前・ポートまで）
    証拠：2つの住所

**秘密と CSP**

11. 自分のサイトが出すページの HTML・JavaScript に、秘密（64字の16進）がない（ChainNative の `hosted-checkout.js` の中は探さなくてよい）。サイトが CSP を出している時は、§2-6の3つを許している
    証拠：探した結果と、ページの応答の頭の CSP の行（出していなければ「出していない」）

**サーバー**

12. 動かしている言語・サイトの仕組みの版が、サポート中である
    証拠：版の番号と、その版のサポートの期限（公式サイトのサポート期間のページで見る）。外へつなげない時は開発者に聞き、分からなければ「未確認」と書く

**Server-side payment link をページの中・重ねて開いた画面で払ってもらう時（§2-7）**

13. ページを出すたびに、その注文のために自分のサーバーが作った新しいリンクが、`data-cn-link` に入っている（`YOUR_SIGNED_LINK` の字のまま・前の注文のリンク・期限の切れたリンクが残っていない）。「Server-side payment link の導入キット」の §6も通してある
    証拠：ページを2回出した時の `data-cn-link` の `ord`・`n`・`exp`（`sig` は伏せてよい）と、Server-side payment link の導入キットの §6の表

**重ねて開く形の時**

14. ボタンに `data-cn-mode="modal"`（小文字）が付いている
    証拠：ページの HTML から抜き出したボタン

### 最後に出すもの

次の形の表を出してください（14行）。当たらない項目は「当たらない」と書きます：Top-up でない時の7・8番／HTML だけのサイト（サーバーで動く言語がない）の12番／§2-7を使わない時の13番／ページの中に置く形でない時の2・4・6番／重ねて開く形でない時の14番。

| 番号 | 見たこと | 結果（合格・不合格・未確認） | 証拠 |
|---|---|---|---|

表の下に、次の5行を必ず書いてください。AI にはできない確かめです。**AI が自分で「済み」にしない**でください。開発者に聞いた答えを、だれの答えかを添えて書きます（例「済み：開発者の答え。AI は見ていない」）。

- 人が行う確かめ1：ChainNative が Embedded Checkout を有効にし、サイトを登録済みか。（済み・まだ）
- 人が行う確かめ2：登録したサイトでページを開き、`Pay`（重ねて開く形はボタン）を押す。その場所に支払いの画面が開く（重ねて開く形は、ボタンを押すと支払いの画面が重ねて開く。ページごと移った時は §2-6）。（済み・まだ）
- 人が行う確かめ3（Top-up の時）：最低額より小さい額を入れて押すと、ボタンの下に断りの文が出る。（済み・まだ・当たらない）
- 人が行う確かめ4：本番の前に、店の最低額を1回払い、`Payment complete` の後に Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になるところまで通す。お金は自分のウォレットに入る。（済み・まだ）
- 人が行う確かめ5（サイトが CSP を出している時）：本番のサイトの応答の頭に、直した CSP が出ている。（済み・まだ・当たらない）

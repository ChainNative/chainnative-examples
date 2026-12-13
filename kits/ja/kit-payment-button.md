# ChainNative 導入キット：支払いボタン（Hosted Checkout の Fixed・Top-up。Embedded Checkout で重ねて開く形も）

> 第1版（2026-12）。

## このファイルの使い方

**店の開発者の方へ**：このファイルを、そのまま自分の AI（Claude Code など）に渡してください。AI が、あなたのサイトのページに、ChainNative の支払いのボタンを置きます。渡す前に §1の用意を済ませてください。

このファイルが扱う形は3つです。

| 形 | 中身 | 押した後 |
|---|---|---|
| Fixed | 決まった額のボタン | 支払いの画面へページごと移る |
| Top-up | 顧客が額を入れる欄とボタン | 支払いの画面へページごと移る |
| Embedded Checkout | 上のボタンを、ページの上に重ねて開く形にしたもの | ページを移らずに、支払いの画面が重ねて開く |

- ページの中の決めた場所に支払いの画面を入れる時は「Embedded Checkout - Inline の導入キット」、注文ごとに額が変わる支払いは「Server-side payment link の導入キット」を使います

**このファイルを渡された AI へ**：次の6つを守って作業してください。

1. **このファイルだけで作業する**。ChainNative の API は呼びません（API の鍵はありません）。ほかの資料を探しに行く必要はありません
2. **分からない値は推測しない**。§1-3のことは、開発者に聞いてから書く。貼る HTML は、開発者が店の画面から写したものをそのまま使う
3. **このファイルにない属性・動きを作らない**。属性は §2-4の9つだけ、ページに届く知らせは §2-5の4つだけです
4. **この3つの形には、秘密も自分のサーバーの作業も必要ありません**。秘密をページに入れる作りにしない
5. **見本にない作りのサイトでは、見本を元に書き直してよい**。ただし §3の決まりは変えない。書き直した後は、必ず §6を通す
6. **書いた後に、§5の順で試し、§6「最後の確かめ」を行う**。code を読んだだけで合格にせず、できあがったページを取り出して証拠を出す

## 1. 前提（始める前に必要なもの）

### 1-1. 店の側で済ませておくこと

1. **店にウォレットがつながっていること**
2. **Hosted Checkout を1つ作る**：左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout**。**Product**（商品の名前）を入れ、**Amount Type** で **Fixed**（決まった額。**Amount** に額を入れる）か **Top-up (customer chooses the amount)**（顧客が額を入れる）を選ぶ。**Redirect URL** に、払い終えた顧客が戻る自分のサイトのページ（お礼のページなど。自分で用意する）を入れて **Create**
   - 通貨は、店の通貨（**Default currency**）に固定です。Amount Type は後から変えられません
   - 商品・額が違うものを売る時は、それぞれ Hosted Checkout を作ります
3. **ボタンを置くページのサイトは、その Hosted Checkout の Redirect URL のサイトと同じにする**（`https://`・名前・ポートまで。違うと、支払いを始められません）
4. **重ねて開く形を使う時だけ**：お店の Embedded Checkout が有効で、ボタンを置くサイトが登録されていること。有効にするのも、サイトを登録するのも ChainNative です（店の画面ではできません）
   - 申し込み方：店の画面の **Support Inquiry** から、「Embedded Checkout を使いたい」と、サイトの住所を添えて送る
   - 住所は `https://` で始まるサイトの名前（例 `https://shop.example.com`）。`/` の後ろの道・`?` の後ろは入れない。**5つまで**。`http://` のサイトは登録できない
   - 登録してから効くまで、1分ほどかかることがあります。追加の料金はありません（Basic プランに含まれます）

### 1-2. ページに入れるもの

- 一覧の、使う行の右の **Snippet** を押し、画面 **Installation Snippet** の **Copy** で写した HTML。**全部そのまま**使います
- 重ねて開く形にする時は、画面の切り替えで **Window on your site** を選んでから **Copy** を押す（切り替えは、Embedded Checkout が有効な店にだけ出ます）。今までのボタンに、自分で `data-cn-mode="modal"` を足しても同じです
- 秘密はありません

### 1-3. AI が、書く前に開発者に聞くこと

1. サイトの作り（そのままの HTML・テンプレート・WordPress・React など）と、ボタンを置くページ・その中の場所
2. Fixed か Top-up か。開発者が写した Snippet の HTML
3. ページごと移る形か、重ねて開く形か。重ねて開く時は、§1-1の4が済んでいるか
4. 店の通貨（**Default currency**）。Top-up の額の欄のそばに、単位として書きます
5. サイトが CSP（Content-Security-Policy）を出しているか。出しているなら、どこで出しているか（`_headers`・`<meta>`・サーバーの設定など）（§2-6）

## 2. やることの順番

**写した Snippet を貼る →（Top-up の時）額の欄のそばに単位を書く →（重ねて開く時）`data-cn-mode="modal"` を確かめる**、の順です。書いた後に、§5の順で試します。

### 2-1. Snippet を貼る

- Snippet は2つの部分でできています。1つ目の `<script>` の行＝ボタンを動かす部品。**1つのページに1回だけ**置く（`<head>` の中など。ボタンのないページには必要ありません）。2つ目の `<button>`＝ボタンそのもの。同じページのどこに、何個置いてもかまいません
- 同じページにボタンを2つ以上置く時は、ボタンの字か、そばの字で、何の支払いかが分かるようにする（額を書く時は、店の画面の **Amount** と合わせる）
- ボタンの `data-checkout-id` の値は、写したまま使う。ボタンの字（`Pay Now`）は変えてかまいません
- 押すと、ボタンは `Processing...` になり、顧客は ChainNative の支払いの画面へ**ページごと移ります**。払い終えると、Redirect URL のページへ自動で戻ります
- 店の画面で商品名・額・Redirect URL を後から変えても、貼ったボタンは貼り直さなくて動きます（次の支払いから新しい設定）

### 2-2. Top-up の時：額の欄

- 写した Snippet には、額を入れる欄（`<input>`）と、ボタンの `data-amount-input`（その欄の CSS の選び方）が付いています。押した時、その欄の値が額として送られます
- 欄のそばに、**通貨の単位（例「USD」）を書く**（欄の薄い字は、顧客が打ち始めると消えます）。欄の見出し（`<label>`）は足してかまいません。欄の `id` と、ボタンの属性は変えない
- 額が店の最低額（既定は10 USD 相当）より小さい時・空の時は、支払いは始まらず、ボタンの下に断りの文が出ます（§2-6）。ボタンはもう一度押せます。空の時も、ChainNative への問い合わせは1回送られ、その答えの文が出ます

### 2-3. 重ねて開く形

- ボタンに `data-cn-mode="modal"`（小文字）が付いていると、押した時に、ページを移らず、ページの上に支払いの画面が重ねて開きます（PC は幅最大480px・高さ最大720px。スマホは画面いっぱい）
- 閉じ方は、× を押す・Esc キー・ブラウザーの「戻る」。支払いは一度に1つです（開いている間に別のボタンを押すと、ボタンの下に `Another payment is in progress.` と出ます）
- **ChainNative が登録していないサイトでは、重ねて開かず、ページごと移ります**（ボタンは動きます）

### 2-4. 属性の一覧（この9つだけ）

| 属性 | 値 | 意味 |
|---|---|---|
| `data-checkout-id` | Checkout ID | 必須。空なら何も起きない |
| `data-cn-mode` | `modal`（ページの上に重ねて開く）・`embed`（ページの中＝Embedded Checkout - Inline の導入キット。`<div>` などの箱に付けるもので、ボタンに付けると `modal` と同じ） | ない時は、支払いの画面へページごと移る。`Modal` のように大文字を混ぜた値・空・ほかの値は、付けないのと同じ |
| `data-amount-input` | 額の入力欄の CSS の選び方 | Top-up の時。押した時、その欄の値を額として送る |
| `data-cn-link` | 署名つきのリンク | Server-side payment link の時だけ（§2-7） |
| `data-cn-size` | `s`・`l`（書かなければ中） | ボタンの大きさ |
| `data-cn-theme` | `dark`・`light`（書かなければ赤） | 色 |
| `data-cn-shape` | `pill`（書かなければ角丸） | 形 |
| `data-cn-width` | `full`（書かなければ自動） | 幅いっぱい |
| `data-style` | `none` | ChainNative の見た目を一切当てない（ボタン・額の欄・断りの文。自分のサイトの CSS が効く） |

- **額や注文番号を、属性に入れることはできません**。Fixed の額は Hosted Checkout に登録した額、Top-up は `data-amount-input` の欄の額です
- 支払いの画面（移った先のページ・重ねて開いた画面の中）は ChainNative の画面です。自分のサイトの CSS は効きません

### 2-5. 払い終えた後の動きと、ページに届く知らせ

- **ページごと移る形**：払い終えると、その Hosted Checkout の今の **Redirect URL** のページへ自動で戻ります
- **重ねて開く形**：重ねて開いた支払いの画面の下に `Payment complete`・`Returning in 3 s` と、ボタン `Stay`・`Return now` が出ます。3秒たつと Redirect URL のページへ自動で移ります（`Return now`＝すぐ移る／`Stay`＝重ねて開いた画面を閉じて今のページに残る）
- 重ねて開く時は、ページの JavaScript で次の4つの知らせを受けられます。知らせはボタンに届き、親の要素へも伝わります。中身は、知らせの `detail` に入っています

| 知らせ | `detail` の中身 | いつ |
|---|---|---|
| `cn-checkout:opened` | `checkoutId`・`orderId`・`mode` | ページの上に重ねた枠の中に支払いの画面が出た時（枠が出ただけでは届きません。15秒出なければ `cn-checkout:error`） |
| `cn-checkout:completed` | `checkoutId`・`orderId`・`status`（`processing`／`settled`） | 払い終えた時。`preventDefault()` すると、ページは Redirect URL へ移りません |
| `cn-checkout:closed` | `checkoutId`・`orderId`・`completed` | 閉じた時 |
| `cn-checkout:error` | `checkoutId`・`orderId`・`reason`（`timeout`／`frame-blocked`） | 開けなかった時（1回だけ） |

- **この知らせと、Redirect URL のページに戻ったことは、支払いの証拠にしない**（§3-1の1）
- 支払いが済んだかは、店の画面の **Payments** › **Hosted Checkout** › **View Orders** で見ます（**Status** が `PAID`＝払い終わった）

### 2-6. 断りの文・重ねて開かない時・CSP

| 起きること | 原因 | すること |
|---|---|---|
| ボタンの下に `Origin is not allowed for this checkout` | ボタンを置いたページのサイトが、Redirect URL のサイトと違う／Checkout ID の誤り | 同じサイトのページに置くか、店の画面で Redirect URL を直す。Checkout ID を写した値と見比べる |
| ボタンの下に `Checkout is not active` | その Hosted Checkout が止めてある（Deactivate。元に戻せません） | 新しく作り、Snippet を貼り替える |
| ボタンの下に `amount is required for a top-up checkout`／`amount must be greater than 0` | Top-up で額が空・0以下 | 額を入れて押し直してもらう |
| ボタンの下に `Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <額> <通貨>.` | 額が店の最低額より小さい | 最低額以上の額で押し直してもらう（Fixed の時は、店の画面で額を直す） |
| ボタンの下に `Too many requests, please try again later` | 押す回数が多すぎる | 少し待つ |
| ボタンの下に `Unable to start checkout. Please try again.` | 通信の失敗など | もう一度押す |
| 重ねて開く形なのに、支払いの画面へ**ページごと移る** | ①ChainNative がまだ有効にしていない・そのサイトを登録していない ②登録したサイトと別の住所で開いている（`www` の有無・`http://` と `https://`・ポートの違いも別のサイト）③`data-cn-mode` の値が `modal` でない ④登録の直後（1分ほど待つ） | ①は §1-1の4の申し込み。ブラウザーの開発者の画面（console）に `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` と出ます |
| 重ねて開く画面が15秒たっても開かず、`The payment screen did not load.` と `Open the payment page` が出る | 枠が開けなかった | サイトの CSP を見る（下。frame を許していない） |
| ボタンを押しても何も起きない（ボタンが `Processing...` にならない） | サイトの CSP が、ボタンの部品の script を止めている | CSP に script を許す（下） |
| CSP を出しているサイトで、押すと `Unable to start checkout. Please try again.` | サイトの CSP が、通信を止めている | CSP に通信を許す（下） |

- 断りの文はボタンのすぐ下に出て、次に押すと消えます
- **サイトが CSP を出している時**は、`<script>` の行の住所（`/hosted-checkout.js` の前の部分。例 `https://checkout.chainnative.io`）を、script・通信（重ねて開く時は frame も）に許す。**住所だけを許すのが簡単です**。道まで絞る時は次のとおりで、通信は Checkout ID ごとに1本必要です（Hosted Checkout を足した・作り直した時は、CSP も直す）
  - script：`/hosted-checkout.js`
  - 通信（fetch）：`/checkout/<Checkout ID>/invoice`
  - 重ねて開く時は、frame（枠）：`/embed/o/` で始まる住所
- ボタンの部品は、ページに `<style>` を足します。`style-src` で許していないと、ボタンの見た目が当たらないことがあります（ボタンは動きます）

### 2-7. 注文ごとに額が変わる支払い（Server-side payment link）を、重ねて開いた画面で払ってもらう時

- 先に「Server-side payment link の導入キット」で、自分のサーバーが署名つきのリンクを作るところと、支払いの知らせを受けるところを済ませる
- ボタンは、一覧の、型が `Server-side link` の行の **How to create a payment link** の画面の下の段（見出し `Open in a window on your site (Embedded Checkout)`）の HTML を写す。`data-cn-link="YOUR_SIGNED_LINK"` の `YOUR_SIGNED_LINK` を、ページを出す時に、自分のサーバーがその注文のために作った署名つきのリンクに置き換える（§4-4）。**注文ごとにボタンを1つ**
- ページを開いたままリンクの期限が過ぎると、そのリンクでは払えません。ページを出すたびに新しいリンクを作る
- 登録していないサイトでは、重ねて開かず、リンクのページ（「支払う」のページ）へページごと移ります
- この型の Hosted Checkout に、`data-cn-mode` のないボタンを置くと、押した時に `This checkout does not accept invoices from the button` と出ます
- サイトが CSP を出している時は、通信（fetch）に `/checkout/<Checkout ID>/receive-invoice` も許す

## 3. 守る決まり

### 3-1. つなぐ時の決まり

1. **`cn-checkout:completed` の知らせと、Redirect URL のページに戻ったことを、支払いの証拠にしない**。それだけで、品物・権利・残高を渡さない（どちらも、顧客の側で作れます）。画面の表示を変える・お礼を出す、に使う
2. **Fixed・Top-up のボタンは、誰が払ったかを自分の仕組みと自動では結びません**。支払いを見て、人が品物・権利を渡す形です。自動で渡す仕組みが必要な時は、Server-side payment link を使う（Server-side payment link の導入キット）
3. **額・注文番号を属性に入れない**（読まれません）
4. **`<script>` の行は、1つのページに1回**
5. **ボタンを置くページのサイト＝Redirect URL のサイト**（重ねて開く時は、ChainNative が登録したサイトとも同じ）。`www` の有無・`http://` と `https://`・ポートが違えば別のサイトです
6. **`data-checkout-id` の値と `<script>` の行の住所を書き換えない**。写したもののまま使う
7. **秘密をページに入れない**。この3つの形に秘密はありません

### 3-2. サーバーの守り

1. **言語と、サイトの仕組み（本体・部品）を、サポート中の版の最新に保つ**
2. **自分のサイトに秘密もウォレットの鍵もありません**。ただし、ページを書き換えられると、ボタンを別のものに差し替えられます。サイトの管理の画面と、ページを置いている場所を守る

## 4. 見本の code

`https://checkout.chainnative.io`（本番の ChainNative の住所）と `<Checkout ID>` のところは、店の画面に、実際の値が入った形で出ています。**画面から写したものをそのまま使う**のが確実です。

### 4-1. Fixed（ページごと移る）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>">Pay Now</button>
```

### 4-2. Top-up（ページごと移る）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<input type="text" inputmode="decimal" id="chainnative-amount-<Checkout ID>" placeholder="Amount (USD)" /> USD
<button data-checkout-id="<Checkout ID>" data-amount-input="#chainnative-amount-<Checkout ID>">Pay Now</button>
```

- 欄のそばの単位（見本は `USD`）は、店の通貨に合わせて自分で書き足す

### 4-3. 重ねて開く（Fixed の例。Top-up も、ボタンに同じ1行を足す）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal">Pay Now</button>
```

### 4-4. Server-side payment link を重ねて開く形で（§2-7。リンクは自分のサーバーが注文ごとに作る）

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal" data-cn-link="YOUR_SIGNED_LINK">Pay Now</button>
```

## 5. 試し方

この順に試します。(1) と (2) は、お金がかかりません。

| 順 | すること | 確かめること | お金 |
|---|---|---|---|
| (1) | AI が、§6の1〜9番（§2-7を使う時は11番も）を自分で点検する | ページの HTML が決まりどおりか | かからない |
| (2) | 人が、ページを開いてボタンを押す（払わない） | 支払いの画面へ移ること（重ねて開く形は、支払いの画面が重ねて開くこと）。Top-up は、最低額より小さい額で断りの文が出ること | かからない |
| (3) | **本番の前に、店の最低額（既定は10 USD 相当）を1回払う** | 払い終えた後に Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になること | 払ったお金は自分のウォレットに入ります（送金の手数料は掛かります） |

- (2)・(3) は、Redirect URL と同じサイトのページでしか確かめられません。重ねて開く形は、ChainNative が登録したサイト（`https://`）の上でだけ開きます

## 6. 最後の確かめ

つなぐ作業が終わったら、次の点検を行ってください。

### 決まり

- code を読んだだけで「合格」にしないでください。実際にできあがったページ（サーバーが返す HTML）を取り出し、出た結果を証拠として示してください。HTML だけのサイトは、手元で配ったものを証拠にしてかまいません
- 手元では、ボタンの部品（`hosted-checkout.js`）を読み込めないことがあります。その時、9番の CSP は、CSP の行と §2-6の住所を並べたものを証拠にします。確かめのために作った道具は、サイトに残さない
- 落ちた項目は直し、その項目をもう一度確かめてください
- 試せなかった項目は「未確認」と書いてください。合格にしないでください

### 点検すること

**置き方**

1. できあがったページに、`hosted-checkout.js` の `<script>` の行が **1回だけ**あり、住所が開発者の写したものと1字も違わない
   証拠：ページの HTML から抜き出した `<script>` の行と、その数
2. ボタンに `data-checkout-id` が付いていて、値が開発者の写したものと1字も違わない
   証拠：ページの HTML から抜き出したボタンと、2つの値
3. 属性が §2-4の9つの中のものだけで、額・注文番号を属性に入れていない
4. ボタンを置くページのサイトと、Redirect URL のサイトが同じである（`https://`・名前・ポートまで）
   証拠：2つの住所

**Top-up の時**

5. `data-amount-input` の選び方が、ページに1つだけある額の欄を指している
   証拠：選び方と、ページの中でそれに当たる要素の数
6. 額の欄のそばに、通貨の単位が書いてある

**重ねて開く形の時**

7. ボタンに `data-cn-mode="modal"`（小文字）が付いている
   証拠：ページの HTML から抜き出したボタン

**払い終えた後**

8. `cn-checkout:completed` を受けたところ・Redirect URL のページで、品物・権利・残高を自動で渡していない
   証拠：その知らせを受ける code と、Redirect URL のページの code の中身（なければ「ない」）

**秘密と CSP**

9. 自分のサイトが出すページの HTML・JavaScript に、秘密（64字の16進）がない（ChainNative の `hosted-checkout.js` の中は探さなくてよい）。サイトが CSP を出している時は、§2-6のものを許している
   証拠：探した結果と、ページの応答の頭の CSP の行（出していなければ「出していない」）

**サーバー**

10. 動かしている言語・サイトの仕組みの版が、サポート中である
    証拠：版の番号と、その版のサポートの期限（公式サイトのサポート期間のページで見る）。外へつなげない時は開発者に聞き、分からなければ「未確認」と書く

**Server-side payment link を重ねて開いた画面で払ってもらう時（§2-7）**

11. ページを出すたびに、その注文のために自分のサーバーが作った新しいリンクが、`data-cn-link` に入っている（`YOUR_SIGNED_LINK` の字のまま・前の注文のリンク・期限の切れたリンクが残っていない）。「Server-side payment link の導入キット」の §6も通してある
    証拠：ページを2回出した時の `data-cn-link` の `ord`・`n`・`exp`（`sig` は伏せてよい）と、Server-side payment link の導入キットの §6の表

### 最後に出すもの

次の形の表を出してください（11行）。当たらない項目は「当たらない」と書きます：Top-up でない時の5・6番／重ねて開かない時の7番／HTML だけのサイト（サーバーで動く言語がない）の10番／§2-7を使わない時の11番。

| 番号 | 見たこと | 結果（合格・不合格・未確認） | 証拠 |
|---|---|---|---|

表の下に、次の5行を必ず書いてください。AI にはできない確かめです。**AI が自分で「済み」にしない**でください。開発者に聞いた答えを、誰の答えかを添えて書きます（例「済み：開発者の答え。AI は見ていない」）。

- 人が行う確かめ1（重ねて開く時）：ChainNative が Embedded Checkout を有効にし、サイトを登録済みか。（済み・まだ・当たらない）
- 人が行う確かめ2：ページを開いてボタンを押す。支払いの画面へ移る（重ねて開く形は、支払いの画面が重ねて開く。ページごと移った時は §2-6）。（済み・まだ）
- 人が行う確かめ3（Top-up の時）：最低額より小さい額を入れて押すと、ボタンの下に断りの文が出る。（済み・まだ・当たらない）
- 人が行う確かめ4：本番の前に、店の最低額を1回払い、Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になるところまで通す。お金は自分のウォレットに入る。（済み・まだ）
- 人が行う確かめ5（サイトが CSP を出している時）：本番のサイトの応答の頭に、直した CSP が出ている。（済み・まだ・当たらない）

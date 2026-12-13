# ChainNative 導入キット：Hosted Checkout（Fixed・Top-up）

> 第2版（2026-12）。

## このファイルの使い方

**店の開発者の方へ**：このファイルを、そのまま自分の AI（Claude Code など）に渡してください。AI が、あなたのサイトのページに、ChainNative の支払いのボタンを置きます。渡す前に §1の用意を済ませてください。

このファイルが扱う形は2つです。

| 形 | 中身 | 押した後 |
|---|---|---|
| Fixed | 決まった額のボタン | 支払いの画面へページごと移る |
| Top-up | 顧客が額を入れる欄とボタン | 支払いの画面へページごと移る |

- 自分のページを離れずに払わせたい時は「Embedded Checkout の導入キット」、注文ごとに額が変わる支払いは「Server-side payment link の導入キット」を使います

**このファイルを渡された AI へ**：次の6つを守って作業してください。

1. **このファイルだけで作業する**。ChainNative の API は呼びません（API の鍵はありません）。ほかの資料を探しに行く必要はありません
2. **分からない値は推測しない**。§1-3のことは、開発者に聞いてから書く。貼る HTML は、開発者が店の画面から写したものをそのまま使う
3. **このファイルにない属性・動きを作らない**。属性は §2-3の7つだけです
4. **この2つの形には、秘密も自分のサーバーの作業も必要ありません**。秘密をページに入れる作りにしない
5. **見本にない作りのサイトでは、見本を元に書き直してよい**。ただし §3の決まりは変えない。書き直した後は、必ず §6を通す
6. **書いた後に、§5の順で試し、§6「最後の確かめ」を行う**。code を読んだだけで合格にせず、できあがったページを取り出して証拠を出す

## 1. 前提（始める前に必要なもの）

### 1-1. 店の側で済ませておくこと

1. **店にウォレットがつながっていること**
2. **Hosted Checkout を1つ作る**：左のメニューの **Payments** › **Hosted Checkout** › **Create Hosted Checkout**。**Product**（商品の名前）を入れ、**Amount Type** で **Fixed**（決まった額。**Amount** に額を入れる）か **Top-up (customer chooses the amount)**（顧客が額を入れる）を選ぶ。**Redirect URL** に、払い終えた顧客が戻る自分のサイトのページ（お礼のページなど。自分で用意する）を入れて **Create**
   - 通貨は、店の通貨（**Default currency**）に固定です。Amount Type は後から変えられません
   - 商品・額が違うものを売る時は、それぞれ Hosted Checkout を作ります
3. **ボタンを置くページのサイトは、その Hosted Checkout の Redirect URL のサイトと同じにする**（`https://`・名前・ポートまで。違うと、支払いを始められません）

### 1-2. ページに入れるもの

- 一覧の、使う行の右の **Snippet** を押し、画面 **Installation Snippet** の **Copy** で写した HTML。**全部そのまま**使います
- 秘密はありません

### 1-3. AI が、書く前に開発者に聞くこと

1. サイトの作り（そのままの HTML・テンプレート・WordPress・React など）と、ボタンを置くページ・その中の場所
2. Fixed か Top-up か。開発者が写した Snippet の HTML。ボタンのそばに額を書く時は、店の画面の **Amount** の値
3. 店の通貨（**Default currency**）。Top-up の額の欄のそばに、単位として書きます
4. サイトが CSP（Content-Security-Policy）を出しているか。出しているなら、どこで出しているか（`_headers`・`<meta>`・サーバーの設定など）（§2-5）
5. ボタンを置くページの本番の住所（`https://`・名前・ポートまで）

## 2. やることの順番

**写した Snippet を貼る →（Top-up の時）額の欄のそばに単位を書く**、の順です。書いた後に、§5の順で試します。

### 2-1. Snippet を貼る

- Snippet は2つの部分でできています。1つ目の `<script>` の行＝ボタンを動かす部品。**1つのページに1回だけ**置く（`<head>` の中など。ボタンのないページには必要ありません）。2つ目の `<button>`＝ボタンそのもの。同じページのどこに、何個置いてもかまいません
- 同じページにボタンを2つ以上置く時は、ボタンの字か、そばの字で、何の支払いかが分かるようにする（額を書く時は、店の画面の **Amount** と合わせる）
- ボタンの `data-checkout-id` の値は、写したまま使う。ボタンの字（`Pay Now`）は変えてかまいません
- 押すと、ボタンは `Processing...` になり、顧客は ChainNative の支払いの画面へ**ページごと移ります**。払い終えると、Redirect URL のページへ自動で戻ります
- 店の画面で商品名・額・Redirect URL を後から変えても、貼ったボタンは貼り直さなくて動きます（次の支払いから新しい設定）

### 2-2. Top-up の時：額の欄

- 写した Snippet には、額を入れる欄（`<input>`）と、ボタンの `data-amount-input`（その欄の CSS の選び方）が付いています。押した時、その欄の値が額として送られます
- 欄のそばに、**通貨の単位（例「USD」）を書く**（欄の薄い字は、顧客が打ち始めると消えます）。欄の見出し（`<label>`）は足してかまいません。欄の `id` と、ボタンの属性は変えない
- 額が店の最低額（既定は10 USD 相当）より小さい時・空の時は、支払いは始まらず、ボタンの下に断りの文が出ます（§2-5）。ボタンはもう一度押せます。空の時も、ChainNative への問い合わせは1回送られ、その答えの文が出ます

### 2-3. 属性の一覧（この7つだけ）

| 属性 | 値 | 意味 |
|---|---|---|
| `data-checkout-id` | Checkout ID | 必須。空なら何も起きない |
| `data-amount-input` | 額の入力欄の CSS の選び方 | Top-up の時。押した時、その欄の値を額として送る |
| `data-cn-size` | `s`・`l`（書かなければ中） | ボタンの大きさ |
| `data-cn-theme` | `dark`・`light`（書かなければ赤） | 色 |
| `data-cn-shape` | `pill`（書かなければ角丸） | 形 |
| `data-cn-width` | `full`（書かなければ自動） | 幅いっぱい |
| `data-style` | `none` | ChainNative の見た目を一切当てない（ボタン・額の欄・断りの文。自分のサイトの CSS が効く） |

- **額や注文番号を、属性に入れることはできません**。Fixed の額は Hosted Checkout に登録した額、Top-up は `data-amount-input` の欄の額です
- 支払いの画面（移った先のページ）は ChainNative の画面です。自分のサイトの CSS は効きません
- ページの上に重ねて開く形・ページの中に置く形（`data-cn-mode`）と、Server-side payment link のリンクを入れる `data-cn-link` は、「Embedded Checkout の導入キット」にあります

### 2-4. 払い終えた後の動き

- 払い終えると、その Hosted Checkout の今の **Redirect URL** のページへ自動で戻ります
- **Redirect URL のページに戻ったことは、支払いの証拠にしない**（§3-1の1）
- 支払いが済んだかは、店の画面の **Payments** › **Hosted Checkout** › **View Orders** で見ます（**Status** が `PAID`＝払い終わった）

### 2-5. 断りの文・CSP

| 起きること | 原因 | すること |
|---|---|---|
| ボタンの下に `Origin is not allowed for this checkout` | ボタンを置いたページのサイトが、Redirect URL のサイトと違う／Checkout ID の誤り | 同じサイトのページに置くか、店の画面で Redirect URL を直す。Checkout ID を写した値と見比べる |
| ボタンの下に `Checkout is not active` | その Hosted Checkout が止めてある（Deactivate。元に戻せません） | 新しく作り、Snippet を貼り替える |
| ボタンの下に `amount is required for a top-up checkout`／`amount must be greater than 0` | Top-up で額が空・0以下 | 額を入れて押し直してもらう |
| ボタンの下に `Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <額> <通貨>.` | 額が店の最低額より小さい | 最低額以上の額で押し直してもらう（Fixed の時は、店の画面で額を直す） |
| 押すと `This checkout does not accept invoices from the button` と出る | ボタンの Checkout ID が、**Amount Type** が **Server-side payment link (your server sets the amount)** の Hosted Checkout のもの（この型は、`data-cn-mode` のないボタンでは払えません） | Fixed か Top-up の Hosted Checkout の Snippet を貼る。注文ごとに額が変わる支払いは「Server-side payment link の導入キット」 |
| ボタンの下に `Too many requests, please try again later` | 押す回数が多すぎる | 少し待つ |
| ボタンの下に `Unable to start checkout. Please try again.` | 通信の失敗など | もう一度押す |
| ボタンを押しても何も起きない（ボタンが `Processing...` にならない） | サイトの CSP が、ボタンの部品の script を止めている | CSP に script を許す（下） |
| CSP を出しているサイトで、押すと `Unable to start checkout. Please try again.` | サイトの CSP が、通信を止めている | CSP に通信を許す（下） |

- 断りの文はボタンのすぐ下に出て、次に押すと消えます
- **サイトが CSP を出している時**は、`<script>` の行の住所（`/hosted-checkout.js` の前の部分。例 `https://checkout.chainnative.io`）を、script・通信に許す。**住所だけを許すのが簡単です**。道まで絞る時は次のとおりで、通信は Checkout ID ごとに1本必要です（Hosted Checkout を足した・作り直した時は、CSP も直す）
  - script：`/hosted-checkout.js`
  - 通信（fetch）：`/checkout/<Checkout ID>/invoice`
- ボタンの部品は、ページに `<style>` を足します。`style-src` で許していないと、ボタンの見た目が当たらないことがあります（ボタンは動きます）

## 3. 守る決まり

### 3-1. つなぐ時の決まり

1. **Redirect URL のページに戻ったことを、支払いの証拠にしない**。それだけで、品物・権利・残高を渡さない（顧客の側で作れます）。画面の表示を変える・お礼を出す、に使う
2. **Fixed・Top-up のボタンは、だれが払ったかを自分の仕組みと自動では結びません**。支払いを見て、人が品物・権利を渡す形です。自動で渡す仕組みが必要な時は、Server-side payment link を使う（Server-side payment link の導入キット）
3. **額・注文番号を属性に入れない**（読まれません）
4. **`<script>` の行は、1つのページに1回**
5. **ボタンを置くページのサイト＝Redirect URL のサイト**。`www` の有無・`http://` と `https://`・ポートが違えば別のサイトです
6. **`data-checkout-id` の値と `<script>` の行の住所を書き換えない**。写したもののまま使う
7. **秘密をページに入れない**。この2つの形に秘密はありません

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

## 5. 試し方

この順に試します。(1) と (2) は、お金がかかりません。

| 順 | すること | 確かめること | お金 |
|---|---|---|---|
| (1) | AI が、§6の1〜8番を自分で点検する | ページの HTML が決まりどおりか | かからない |
| (2) | 人が、ページを開いてボタンを押す（払わない） | 支払いの画面へ移ること。Top-up は、最低額より小さい額で断りの文が出ること | かからない |
| (3) | **本番の前に、店の最低額（既定は10 USD 相当）を1回払う** | 払い終えた後に Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になること | 払ったお金は自分のウォレットに入ります（送金の手数料は掛かります） |

- (2)・(3) は、Redirect URL と同じサイトのページでしか確かめられません

## 6. 最後の確かめ

つなぐ作業が終わったら、次の点検を行ってください。

### 決まり

- code を読んだだけで「合格」にしないでください。実際にできあがったページ（サーバーが返す HTML）を取り出し、出た結果を証拠として示してください。HTML だけのサイトは、手元で配ったものを証拠にしてかまいません
- 手元では、ボタンの部品（`hosted-checkout.js`）を読み込めないことがあります。その時、8番の CSP は、CSP の行と §2-5の住所を並べたものを証拠にします。確かめのために作った道具は、サイトに残さない
- `hosted-checkout.js` は取りに行かなくてかまいません（手元から外へつながない）
- 手元のサーバーが CSP を応答の頭に出さない時も、CSP の行と §2-5の住所を並べたものを証拠にします。本番で効いているかは、人が行う確かめ4です
- 落ちた項目は直し、その項目をもう一度確かめてください
- 試せなかった項目は「未確認」と書いてください。合格にしないでください

### 点検すること

**置き方**

1. できあがったページに、`hosted-checkout.js` の `<script>` の行が **1回だけ**あり、住所が開発者の写したものと1字も違わない
   証拠：ページの HTML から抜き出した `<script>` の行と、その数
2. ボタンに `data-checkout-id` が付いていて、値が開発者の写したものと1字も違わない
   証拠：ページの HTML から抜き出したボタンと、2つの値
3. 属性が §2-3の7つの中のものだけで、額・注文番号を属性に入れていない
4. ボタンを置くページのサイトと、Redirect URL のサイトが同じである（`https://`・名前・ポートまで）
   証拠：§1-3の5の答え（ボタンを置くページの本番の住所）と Redirect URL を並べたもの

**Top-up の時**

5. `data-amount-input` の選び方が、ページに1つだけある額の欄を指している
   証拠：選び方と、ページの中でそれに当たる要素の数
6. 額の欄のそばに、通貨の単位が書いてある

**払い終えた後**

7. Redirect URL のページで、品物・権利・残高を自動で渡していない
   証拠：Redirect URL のページの code の中身（なければ「ない」）

**秘密と CSP**

8. 自分のサイトが出すページの HTML・JavaScript に、秘密（64字の16進）がない（ChainNative の `hosted-checkout.js` の中は探さなくてよい）。サイトが CSP を出している時は、§2-5のものを許している
   証拠：探した結果と、ページの応答の頭の CSP の行（出していなければ「出していない」）

**サーバー**

9. 動かしている言語・サイトの仕組みの版が、サポート中である
   証拠：版の番号と、その版のサポートの期限（公式サイトのサポート期間のページで見る）。外へつなげない時は開発者に聞き、分からなければ「未確認」と書く

### 最後に出すもの

次の形の表を出してください（9行）。当たらない項目は「当たらない」と書きます：Top-up でない時の5・6番／HTML だけのサイト（サーバーで動く言語がない）の9番。

| 番号 | 見たこと | 結果（合格・不合格・未確認） | 証拠 |
|---|---|---|---|

表の下に、次の4行を必ず書いてください。AI にはできない確かめです。**AI が自分で「済み」にしない**でください。開発者に聞いた答えを、だれの答えかを添えて書きます（例「済み：開発者の答え。AI は見ていない」）。

- 人が行う確かめ1：ページを開いてボタンを押す。支払いの画面へ移る。（済み・まだ）
- 人が行う確かめ2（Top-up の時）：最低額より小さい額を入れて押すと、ボタンの下に断りの文が出る。（済み・まだ・当たらない）
- 人が行う確かめ3：本番の前に、店の最低額を1回払い、Redirect URL のページへ戻り、**View Orders** の **Status** が `PAID` になるところまで通す。お金は自分のウォレットに入る。（済み・まだ）
- 人が行う確かめ4（サイトが CSP を出している時）：本番のサイトの応答の頭に、直した CSP が出ている。（済み・まだ・当たらない）

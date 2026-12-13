# ChainNative integration kit: Embedded Checkout

> Version 2 (2026-12). English version of the Japanese original.

## How to use this file

**To the store's developer**: Give this file, as it is, to your AI (Claude Code or similar). The AI puts the ChainNative payment screen on a page of your site (the form that opens on top of the page, or the form placed inside the page). Before you give it, finish the preparation in §1.

**First, create one Hosted Checkout** (Fixed, Top-up or Server-side payment link. §1-1 item 3). Embedded Checkout opens the payment screen of that Hosted Checkout without the customer leaving your page.

This file covers 2 forms.

| Form | How to add it | After pressing |
|---|---|---|
| The form that opens on top of the page | `data-cn-mode="modal"` on a button | The customer does not leave the page; the payment screen opens on top of it |
| The form placed inside the page | `data-cn-mode="embed"` on an element that is not a button (for example `<div>`) | The payment screen opens in that place |

- For a button that moves the whole page to the payment page, use the Hosted Checkout integration kit. For the part where your server creates links for payments whose amount changes with each order, use the Server-side payment link integration kit

**To the AI that received this file**: Follow these 6 rules while you work.

1. **Work from this file only**. Do not call the ChainNative API (there is no API key). You do not need to look for other documents
2. **Do not guess values you do not know**. Ask the developer about the items in §1-3 before you write. For the HTML to paste, the Checkout ID and the `<script>` line, use exactly what the developer copied from the store screens
3. **Do not create attributes or behavior that are not in this file**. There are only the 9 attributes in §2-4, and only the 4 events in §2-5 that reach the page
4. **A fixed amount (Fixed) and an amount the customer enters (Top-up) need no secret and no work on your own server**. Do not build anything that puts a secret in the page. If you want the customer to pay for a payment whose amount changes with each order (Server-side payment link), first finish the part that creates links with the Server-side payment link integration kit (§2-7)
5. **If the site is built in a way the samples do not cover, you may rewrite it based on the samples**. But do not change the rules in §3. After rewriting, you must run §6
6. **After writing, test in the order of §5, then do §6 "Final check"**. Do not pass anything just by reading the code. Run it and show evidence

## 1. Prerequisites (what you need before you start)

### 1-1. What the store finishes beforehand

1. **A wallet is connected to the store**
2. **Embedded Checkout is enabled for the store, and the site that shows the payment screen is registered**. Only ChainNative can enable it and register the site (you cannot do this on the store screens)
   - How to apply: from **Support Inquiry** on the store screens, send "I want to use Embedded Checkout" with the address of your site
   - The address is the name of the site, starting with `https://` (for example `https://shop.example.com`). Only `https://` and the site name (and the port, if needed). Do not include the path after `/` or anything after `?`. **Up to 5**. `http://` sites cannot be registered
   - After registration, it may take about 1 minute to take effect
   - Embedded Checkout (both the form on top of the page and the form inside the page) is included in the Basic plan (no extra charge)
3. **Create one Hosted Checkout**: In the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout**. Set **Amount Type** to **Fixed** (a fixed amount) or **Top-up (customer chooses the amount)** (the customer enters the amount). In **Redirect URL**, enter the page on your site that customers return to after paying
   - If you want the customer to pay for a payment whose amount changes with each order (Server-side payment link), set **Amount Type** to **Server-side payment link (your server sets the amount)** (§2-7)
   - The currency is fixed to the store currency (**Default currency**). Amount Type cannot be changed later
   - To sell things with different products or amounts, create a Hosted Checkout for each
4. **The site of the page where you put the payment screen must be the same as the site of that Hosted Checkout's Redirect URL** (if they differ, the payment cannot start)

### 1-2. Values to put in the page

| Value | Where to find it |
|---|---|
| The `<script>` line (the button component) | In the list, the **Snippet** window of the row you use. Copy the first part of the HTML in the window (`<script src="…/hosted-checkout.js"></script>`) exactly as it is |
| Checkout ID | The value of `data-checkout-id="…"` in the HTML in the same window |

- A Server-side payment link Hosted Checkout has no **Snippet**. You copy from the **How to create a payment link** window instead (§2-7)
- For the form that opens on top of the page: in the list, press **Snippet** on the right of the row you use, and copy the HTML with **Copy** in the **Installation Snippet** window. Use **all of it, as it is**
- For the form that opens on top of the page, choose **Window on your site** with the switch in the window before you press **Copy** (the switch appears only for stores with Embedded Checkout enabled). Adding `data-cn-mode="modal"` yourself to an existing button does the same
- The line for the form placed inside the page cannot be copied from the window on the store screens. You write it yourself, in the form of the samples in §4
- There is no secret (Fixed, Top-up)

### 1-3. What the AI asks the developer before writing

1. How the site is built (plain HTML, templates, WordPress, React, etc.), the page where the payment screen goes, and where on that page
2. Fixed or Top-up. The `<script>` line and the Checkout ID that the developer copied (for the form on top of the page, the Snippet HTML that the developer copied)
3. Whether it opens on top of the page, or is placed inside the page. Whether §1-1 item 2 is done
4. The store currency (**Default currency**). You write it next to the Top-up amount field, as the unit
5. What happens after paying. If you do nothing, after 3 seconds the page automatically moves to the Redirect URL page (§2-5)
6. Whether the site sends a CSP (Content-Security-Policy). If it does, where it is set (`_headers`, `<meta>`, server settings, etc.) (§2-6)
7. Whether the text of the page promises to hand over or add something automatically after payment. If it does, tell the developer about §3-1 item 2

## 2. Order of work

The order is: **place the `<script>` of the button component once → place the button (on top of the page) or the element that holds the payment screen (inside the page) → (for Top-up) place the amount field → decide what happens after paying**. After writing, test in the order of §5.

### 2-1. Place the button component

- Place the `<script>` line from §1-2 **only once** in the page (inside `<head>`, etc.). If a Hosted Checkout Snippet is already pasted in the same page, do not add another one

### 2-2. Place the button (on top of the page) or the element that holds the payment screen (inside the page)

**The form that opens on top of the page**

- When you place 2 or more buttons in the same page, make it clear what each payment is for, with the button text or the text next to it (if you write the amount, match it to **Amount** on the store screens)
- Use the value of the button's `data-checkout-id` exactly as copied. You may change the button text (`Pay Now`)
- If you later change the product name, amount or Redirect URL on the store screens, the pasted button keeps working without pasting it again (the new settings apply from the next payment)
- When the button has `data-cn-mode="modal"` (lowercase), pressing it opens the payment screen on top of the page, without leaving the page (on PC, up to 480px wide and up to 720px high. On smartphones, the full screen)
- To close it: press ×, the Esc key, or the browser's "Back". Only one payment at a time (if another button is pressed while one is open, `Another payment is in progress.` appears below the button)
- **On a site that ChainNative has not registered, it does not open on top of the page; the whole page moves** (the button still works)

**The form placed inside the page**

- On an element that is not a button (for example `<div>`), add `data-checkout-id` and `data-cn-mode="embed"`, and place it where you want the payment screen to appear

```html
<div data-checkout-id="YOUR_CHECKOUT_ID" data-cn-mode="embed"></div>
```

- **How it looks**: One `Pay` button appears in that place. **Anything written inside the element disappears** (write anything you want to keep outside the element). When pressed, the payment screen opens in that place (height 640px. There is no close ×. An × appears only on the message shown when it has not opened after 15 seconds; pressing it goes back to `Pay`)
- When the place is narrower than 320px, or the screen height is less than 420px, it opens not in that place but on top of the page
- If you add `data-cn-mode="embed"` to a `<button>`, `<a>` or `<input>`, it opens on top of the page (it does not go inside the page)
- **To point to the element from your own CSS or JavaScript, use an `id` or `class` you added yourself** (once the button component loads, `data-checkout-id` is removed from the element). The `Pay` button that appears inside has an empty `data-checkout-id`, so do not select with `[data-checkout-id]` in your own CSS or JavaScript
- After it is pressed and while it is working, the button shows `Processing...`. Only one payment at a time (if another button is pressed while one is open, the open one closes and the new one opens)

### 2-3. For Top-up: place the amount field

- For the form on top of the page: the copied Snippet includes a field (`<input>`) for entering the amount, and `data-amount-input` on the button (the CSS selector of that field). When pressed, the value of that field is sent as the amount. Do not change the field's `id` or the button's attributes
- For the form inside the page: place a field (`<input>`) for entering the amount, and add `data-amount-input` (the CSS selector of that field, for example `#amount`) to the element. When pressed, the value of that field is sent as the amount
- Next to the field, **write the currency unit (for example "USD")** (the faint text in the field disappears when the customer starts typing). You may add a label (`<label>`) for the field
- If the amount is less than the store's minimum amount (default: the equivalent of 10 USD) or empty, the payment does not start, and a message appears below the button (§2-6). The button can be pressed again. Even when it is empty, one request is sent to ChainNative, and the message from its answer is shown

### 2-4. List of attributes (only these 9)

| Attribute | Value | Meaning |
|---|---|---|
| `data-checkout-id` | Checkout ID | Always required. If empty, nothing happens |
| `data-cn-mode` | Only 2 values: `embed` (inside the page) and `modal` (on top of the page) | If absent, the whole page moves to the payment page. A value with capital letters such as `Embed`, an empty value, or any other value is the same as not adding it |
| `data-amount-input` | CSS selector of the amount input field (for example `#amount`) | For Top-up. When pressed, the value of that field is sent as the amount |
| `data-cn-link` | Signed link | Only for Server-side payment link (§2-7) |
| `data-cn-size` | `s`, `l` (medium if not written) | Size of the button (for the form inside the page, the `Pay` button) |
| `data-cn-theme` | `dark`, `light` (red if not written) | Color |
| `data-cn-shape` | `pill` (rounded corners if not written) | Shape |
| `data-cn-width` | `full` (automatic if not written) | Full width |
| `data-style` | `none` | Applies no ChainNative styling at all (button, amount field, message. Your own site's CSS applies) |

- **You cannot put an amount or an order number in an attribute**. For Fixed, the amount is the one registered in the Hosted Checkout; for Top-up, it is the amount in the `data-amount-input` field
- The payment screen inside the frame is a ChainNative screen. Your own site's CSS does not apply to it

### 2-5. What happens after paying, and the events that reach the page

- **Inside the page**: after paying, `Payment complete` and `Returning in 3 s`, with the buttons `Stay` and `Return now`, appear below the frame. After 3 seconds, the page automatically moves to the page of the Hosted Checkout's current **Redirect URL** (`Return now` = move right away / `Stay` = stay on the current page)
- **On top of the page**: below the payment screen opened on top of the page, `Payment complete` and `Returning in 3 s`, with the buttons `Stay` and `Return now`, appear. After 3 seconds, the page automatically moves to the Redirect URL page (`Return now` = move right away / `Stay` = close the payment screen and stay on the current page)
- Your page's JavaScript can receive the following 4 events. The events reach the button or element with `data-cn-mode` and also bubble up to its parent elements. The content is in the event's `detail`

| Event | Content of `detail` | When |
|---|---|---|
| `cn-checkout:opened` | `checkoutId`, `orderId`, `mode` | When the payment screen appears inside the frame (it does not arrive when only the frame appears. If the screen does not appear within 15 seconds, `cn-checkout:error`) |
| `cn-checkout:completed` | `checkoutId`, `orderId`, `status` (`processing` / `settled`) | When payment is finished. If you call `preventDefault()`, the page does not move to the Redirect URL (below the frame, only `Payment complete` remains) |
| `cn-checkout:closed` | `checkoutId`, `orderId`, `completed` | When it closes |
| `cn-checkout:error` | `checkoutId`, `orderId`, `reason` (`timeout` / `frame-blocked`) | When it could not open (only once) |

- **Do not treat these events, or the return to the Redirect URL page, as proof of payment** (§3-1 item 1)
- To see whether a payment is done, use **Payments** › **Hosted Checkout** › **View Orders** on the store screens (**Status** `PAID` = paid). For the final check, use the invoice details under **Invoice** on that row

### 2-6. When it does not open on top of the page or inside the page, messages, and CSP

| What happens | Cause | What to do |
|---|---|---|
| Pressing `Pay` makes **the whole page move to the payment page** instead of opening inside the page | ① ChainNative has not enabled it yet, or has not registered the site ② the page is opened at an address different from the registered site (with or without `www`, `http://` vs `https://`, and a different port are all different sites) ③ the value of `data-cn-mode` is not `embed` ④ right after registration (wait about 1 minute) | For ①, apply as in §1-1 item 2. The browser's developer screen (console) shows `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` |
| In the form on top of the page, **the whole page moves to the payment page** | ① ChainNative has not enabled it yet, or has not registered the site ② the page is opened at an address different from the registered site (with or without `www`, `http://` vs `https://`, and a different port are all different sites) ③ the value of `data-cn-mode` is not `modal` ④ right after registration (wait about 1 minute) | For ①, apply as in §1-1 item 2. The browser's developer screen (console) shows `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` |
| `Origin is not allowed for this checkout` below the button | The site of the page where the element is placed differs from the site of the Redirect URL / wrong Checkout ID | Place it on a page of the same site, or fix the Redirect URL on the store screens. Compare the Checkout ID with the value in the window |
| `Checkout is not active` below the button | That Hosted Checkout is stopped (Deactivate. This cannot be undone) | Create a new one and replace the Checkout ID |
| `amount is required for a top-up checkout` / `amount must be greater than 0` below the button | For Top-up, the amount is empty, or 0 or less | Ask the customer to enter an amount and press again |
| ` Minimum amount is <amount> <currency>.` at the end of the message below the button | The amount is less than the store's minimum amount | Ask the customer to press again with an amount at or above the minimum (for Fixed, fix the amount on the store screens) |
| `Too many requests, please try again later` below the button | Pressed too many times | Wait a little |
| `Unable to start checkout. Please try again.` below the button | A network failure, etc. | Press again |
| It does not open after 15 seconds, and `The payment screen did not load.` and `Open the payment page` appear | The frame could not open | Check the site's CSP (below. Frames are not allowed) |
| The `Pay` button does not appear (the element stays empty) | The site's CSP blocks the script of the button component | Allow the script in the CSP (below) |
| Nothing happens when the button is pressed (the button does not change to `Processing...`) | The site's CSP blocks the script of the button component | Allow the script in the CSP (below) |
| On a site that sends a CSP, pressing shows `Unable to start checkout. Please try again.` | The site's CSP blocks the network request | Allow the network request in the CSP (below) |

- The message appears right below the button, and disappears on the next press
- **When the site sends a CSP**, allow the address of the `<script>` line (the part before `/hosted-checkout.js`, for example `https://checkout.chainnative.io`) for 3 things: script, frame and network requests. **Allowing only the address is the simplest**. If you narrow it down to paths, use the following 3; network requests need 1 entry per Checkout ID (when you add or recreate a Hosted Checkout, fix the CSP too)
  - script: `/hosted-checkout.js`
  - frame (the frame inside the page): addresses starting with `/embed/o/`
  - network request (fetch): `/checkout/<Checkout ID>/invoice`
- The button component adds 2 `<style>` elements to the page. If `style-src` does not allow them, the button's styling may not apply (the button still works)

### 2-7. When you want the customer to pay in the form placed inside the page or on top of the page for a payment whose amount changes with each order (Server-side payment link)

- First, with the Server-side payment link integration kit, finish the part where your server creates signed links and the part that receives payment notifications
- **Inside the page**: when showing the page, put the signed link that your server created for that order into the element's `data-cn-link` (§4-3). **One element per order**. There is no form that fetches the link when pressed
- **On top of the page**: for the button, copy the HTML in the lower section (heading `Open in a window on your site (Embedded Checkout)`) of the **How to create a payment link** window on the list row whose **Type** is `Server-side link`. When showing the page, replace `YOUR_SIGNED_LINK` in `data-cn-link="YOUR_SIGNED_LINK"` with the signed link that your server created for that order (§4-5). **One button per order**
- Put the link in with HTML attribute escaping (your template's escaping is fine; `&` becomes `&amp;`, and the browser turns it back)
- If the link expires while the page stays open, that link can no longer be used to pay. Create a new link each time you show the page
- The link must be 1024 bytes or less, and must start with the address of the `<script>` line + `/pay/<that element's Checkout ID>?`. If it does not match, nothing is sent, and `Unable to start checkout. Please try again.` appears below the button
- On a site that is not registered, it does not open on top of the page; the whole page moves to the link's page (the "pay" page)
- If you place a button without `data-cn-mode` for a Hosted Checkout of this type, pressing it shows `This checkout does not accept invoices from the button`
- This form needs a secret and your own server. Handle the secret as the rules of the Server-side payment link integration kit say
- When the site sends a CSP, also allow `/checkout/<Checkout ID>/receive-invoice` for network requests (fetch) (§2-6)

## 3. Rules to follow

### 3-1. Rules for the integration

1. **Do not treat the `cn-checkout:completed` event, or the return to the Redirect URL page, as proof of payment**. Do not hand over goods, rights or balance just because of these (both can be made on the customer's side). Use them to change what the screen shows or to show a thank-you message
2. **Fixed and Top-up buttons do not automatically link who paid to your own system**. It is a form where a person looks at the payment and hands over the goods or rights. **When you need a system that hands over goods or rights automatically, use Server-side payment link** (the Server-side payment link integration kit. The form where your own server receives and checks payment notifications)
3. **Do not put the amount or the order number in attributes** (they are not read)
4. **The value of `data-cn-mode` is lowercase `modal` (add it to a button) or `embed` (add it to an element that is not a button)**
5. **The site of the page where you place it = the registered site = the site of the Redirect URL**. With or without `www`, `http://` vs `https://`, and a different port are all different sites
6. **The `<script>` line appears once per page**
7. **Do not put secrets in pages**. Fixed and Top-up have no secret. For Server-side payment link, create the link inside your own server, and put only the finished link in the page
8. **Do not write anything you want to keep inside the element** (it disappears)
9. **Do not rewrite the value of `data-checkout-id` or the address in the `<script>` line**. Use them as copied

### 3-2. Protecting the server

1. **Keep the language and the site's platform (core and components) on the latest supported version**
2. **In the Fixed and Top-up forms, your site holds no secret and no wallet keys**. But if someone rewrites your page, they can replace the payment screen with something else. Protect your site's admin screens and the place where your pages are stored

## 4. Sample code

`https://checkout.chainnative.io` (production) is the address in the `<script>` line of the **Snippet** window on the store screens (the part before `/hosted-checkout.js`), and `<Checkout ID>` is the Checkout ID. Use the `<script>` line exactly as copied from the window.

### 4-1. Fixed (a fixed amount)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<div data-checkout-id="<Checkout ID>" data-cn-mode="embed"></div>
```

### 4-2. Top-up (the customer enters the amount)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<input type="text" inputmode="decimal" id="amount" placeholder="Amount (USD)" /> USD
<div data-checkout-id="<Checkout ID>" data-cn-mode="embed" data-amount-input="#amount"></div>
```

- Match the `placeholder` and the unit next to the field (`USD` in the sample) to the store currency

### 4-3. Server-side payment link (§2-7. Your server creates the link for each order)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<div data-checkout-id="<Checkout ID>" data-cn-mode="embed" data-cn-link="YOUR_SIGNED_LINK"></div>
```

- Replace `YOUR_SIGNED_LINK` with the signed link that your server created for that order

### 4-4. Open on top of the page (A Fixed example. For Top-up, add `data-cn-mode="modal"` to the button)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal">Pay Now</button>
```

### 4-5. Server-side payment link on top of the page (§2-7. Your server creates the link for each order)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal" data-cn-link="YOUR_SIGNED_LINK">Pay Now</button>
```

## 5. How to test

Test in this order. (1) and (2) need no money.

| Step | What to do | What to check | Money |
|---|---|---|---|
| (1) | The AI checks items 1 to 11 of §6 itself (also item 14 for the form on top of the page, and item 13 when you use §2-7) | Whether the page HTML follows the rules | Not needed |
| (2) | A person opens the page on the registered site and presses `Pay` (for the form on top of the page, the button) (does not pay) | The payment screen opens in that place (for the form on top of the page, the payment screen opens on top of the page). For Top-up, a message appears for an amount less than the minimum | Not needed |
| (3) | **Before going live, pay the store's minimum amount (default: the equivalent of 10 USD) once** | `Payment complete` appears, the page returns to the Redirect URL page, and **Status** in **View Orders** becomes `PAID` | What you pay arrives in your own wallet (the network fee applies). |

- (2) and (3) can be checked only on the registered site (`https://`) (a local `localhost` cannot be registered)

## 6. Final check

When the integration work is done, do the following checks.

### Rules

- Do not mark anything "pass" just by reading the code. Take the actual finished page (the HTML the server returns), and show the results as evidence. For an HTML-only site, you may use what you serve locally as evidence
- Locally, the button component (`hosted-checkout.js`) may fail to load. In that case, for item 11, use the CSP line and the addresses in §2-6 side by side as evidence. Do not leave tools you made for checking on the site
- Fix the items that fail, and check those items again
- For items you could not test, write "unconfirmed". Do not mark them as pass

### What to check

**Placement** (items 2, 4 and 6 are for the form placed inside the page)

1. The finished page has the `<script>` line for `hosted-checkout.js` **only once**, and its address is exactly the same, character for character, as what the developer copied
   Evidence: the `<script>` line taken from the page HTML, and how many there are
2. The element that holds the payment screen is not a button (`<button>`, `<a>` or `<input>`), and has `data-checkout-id` and `data-cn-mode="embed"` (lowercase)
   Evidence: the element taken from the page HTML
3. The value of `data-checkout-id` is exactly the same, character for character, as the Checkout ID the developer copied
   Evidence: the 2 values
4. The element is empty inside (nothing is written there that would be a problem if it disappeared)
5. The attributes are only from the 9 in §2-4, and no amount or order number is put in an attribute
6. The place where the element is put is 320px wide or more
   Evidence: the width measured by opening the page on the narrowest screen customers use (for example 375px wide) (if you cannot measure it, "unconfirmed"). Changing to the form on top of the page on screens narrower than that is the defined behavior, and is not a fail. If the page has no `<meta name="viewport">`, smartphones draw it about 980px wide. Measure in a 375px window, and also write whether there is a viewport

**For Top-up**

7. The `data-amount-input` selector points to the one and only amount field in the page
   Evidence: the selector, and how many elements in the page match it
8. The currency unit is written next to the amount field

**After paying**

9. Where `cn-checkout:completed` is received, and on the Redirect URL page, goods, rights or balance are not handed over automatically
   Evidence: the content of the code that receives the event, and of the code of the Redirect URL page (if there is none, "none")
10. The site of the page where the element is placed and the site of the Redirect URL are the same (including `https://`, the name and the port)
    Evidence: the 2 addresses

**Secrets and CSP**

11. The page HTML and JavaScript that your site serves contain no secret (64 hex characters) (you do not need to search inside ChainNative's `hosted-checkout.js`). When the site sends a CSP, it allows the 3 things in §2-6
    Evidence: the search result, and the CSP line in the page's response headers (if it does not send one, "does not send")

**Server**

12. The language and site platform versions you run are supported
    Evidence: the version numbers, and the end of support for those versions (see the support period page on the official site). If you cannot connect to the outside, ask the developer; if it is not known, write "unconfirmed"

**When the customer pays in the form placed inside the page or on top of the page for a Server-side payment link (§2-7)**

13. Each time the page is shown, `data-cn-link` holds a new link that your server created for that order (no `YOUR_SIGNED_LINK` text left as it is, no link from a previous order, no expired link). §6 of the Server-side payment link integration kit has also been run
    Evidence: `ord`, `n` and `exp` of `data-cn-link` when the page was shown twice (you may hide `sig`), and the §6 table of the Server-side payment link integration kit

**For the form that opens on top of the page**

14. The button has `data-cn-mode="modal"` (lowercase)
    Evidence: the button taken from the page HTML

### What to output at the end

Output a table in this form (14 rows). For items that do not apply, write "does not apply": items 7 and 8 when it is not Top-up / item 12 for an HTML-only site (no language running on the server) / item 13 when you do not use §2-7 / items 2, 4 and 6 when it is not the form placed inside the page / item 14 when it is not the form that opens on top of the page.

| No. | What was checked | Result (pass, fail, unconfirmed) | Evidence |
|---|---|---|---|

Below the table, you must write the following 5 lines. These are checks an AI cannot do. **The AI must not mark them "done" itself**. Write the developer's answer, and say whose answer it is (for example "done: the developer's answer. The AI has not seen it").

- Check by a person 1: Has ChainNative enabled Embedded Checkout and registered the site? (done / not yet)
- Check by a person 2: Open the page on the registered site and press `Pay` (for the form on top of the page, the button). The payment screen opens in that place (for the form on top of the page, pressing the button opens the payment screen on top of the page. If the whole page moves, see §2-6). (done / not yet)
- Check by a person 3 (for Top-up): Enter an amount less than the minimum and press. A message appears below the button. (done / not yet / does not apply)
- Check by a person 4: Before going live, pay the store's minimum amount once, and go through until, after `Payment complete`, the page returns to the Redirect URL page and **Status** in **View Orders** becomes `PAID`. The money goes into your own wallet. (done / not yet)
- Check by a person 5 (when the site sends a CSP): The updated CSP appears in the response headers of the live site. (done / not yet / does not apply)

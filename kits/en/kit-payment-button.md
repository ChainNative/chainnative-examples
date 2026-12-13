# ChainNative integration kit: Payment button (Hosted Checkout: Fixed and Top-up, and Embedded Checkout on top of the page)

> Version 1 (2026-12). English version of the Japanese original.

## How to use this file

**To the store's developer**: Give this file, as it is, to your AI (Claude Code or similar). The AI places a ChainNative payment button on a page of your site. Before you give it, finish the preparation in §1.

This file covers 3 forms.

| Form | What it is | After pressing |
|---|---|---|
| Fixed | A button for a fixed amount | The whole page moves to the payment page |
| Top-up | A field where the customer enters the amount, and a button | The whole page moves to the payment page |
| Embedded Checkout | The buttons above, made to open on top of the page | The customer does not leave the page; the payment screen opens on top of it |

- To put the payment screen in a chosen place inside the page, use the Embedded Checkout - Inline integration kit. For a payment whose amount changes with each order, use the Server-side payment link integration kit

**To the AI that received this file**: Follow these 6 rules while you work.

1. **Work from this file only**. Do not call the ChainNative API (there is no API key). You do not need to look for other documents
2. **Do not guess values you do not know**. Ask the developer about the items in §1-3 before you write. For the HTML to paste, use exactly what the developer copied from the store screens
3. **Do not create attributes or behavior that are not in this file**. There are only the 9 attributes in §2-4, and only the 4 events in §2-5 that reach the page
4. **These 3 forms need no secret and no work on your own server**. Do not build anything that puts a secret in the page
5. **If the site is built in a way the samples do not cover, you may rewrite it based on the samples**. But do not change the rules in §3. After rewriting, you must run §6
6. **After writing, test in the order of §5, then do §6 "Final check"**. Do not pass anything just by reading the code. Take the finished page and show evidence

## 1. Prerequisites (what you need before you start)

### 1-1. What the store finishes beforehand

1. **A wallet is connected to the store**
2. **Create one Hosted Checkout**: In the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout**. Enter **Product** (the product name), and under **Amount Type** choose **Fixed** (a fixed amount. Enter the amount in **Amount**) or **Top-up (customer chooses the amount)** (the customer enters the amount). In **Redirect URL**, enter the page on your site that customers return to after paying (a thank-you page, etc. You prepare it yourself), then **Create**
   - The currency is fixed to the store currency (**Default currency**). Amount Type cannot be changed later
   - To sell things with different products or amounts, create a Hosted Checkout for each
3. **The site of the page where you place the button must be the same as the site of that Hosted Checkout's Redirect URL** (including `https://`, the name and the port. If they differ, the payment cannot start)
4. **Only when you use the form that opens on top of the page**: Embedded Checkout is enabled for the store, and the site where you place the button is registered. Only ChainNative can enable it and register the site (you cannot do this on the store screens)
   - How to apply: from **Support Inquiry** on the store screens, send "I want to use Embedded Checkout" with the address of your site
   - The address is the name of the site, starting with `https://` (for example `https://shop.example.com`). Do not include the path after `/` or anything after `?`. **Up to 5**. `http://` sites cannot be registered
   - After registration, it may take about 1 minute to take effect. There is no extra charge (it is included in the Basic plan)

### 1-2. What to put in the page

- In the list, press **Snippet** on the right of the row you use, and copy the HTML with **Copy** in the **Installation Snippet** window. Use **all of it, as it is**
- For the form that opens on top of the page, choose **Window on your site** with the switch in the window before you press **Copy** (the switch appears only for stores with Embedded Checkout enabled). Adding `data-cn-mode="modal"` yourself to an existing button does the same
- There is no secret

### 1-3. What the AI asks the developer before writing

1. How the site is built (plain HTML, templates, WordPress, React, etc.), the page where the button goes, and where on that page
2. Fixed or Top-up. The Snippet HTML that the developer copied
3. Whether the whole page moves, or it opens on top of the page. If on top of the page, whether §1-1 item 4 is done
4. The store currency (**Default currency**). You write it next to the Top-up amount field, as the unit
5. Whether the site sends a CSP (Content-Security-Policy). If it does, where it is set (`_headers`, `<meta>`, server settings, etc.) (§2-6)

## 2. Order of work

The order is: **paste the copied Snippet → (for Top-up) write the unit next to the amount field → (for the form on top of the page) check `data-cn-mode="modal"`**. After writing, test in the order of §5.

### 2-1. Paste the Snippet

- The Snippet has 2 parts. The first, the `<script>` line = the component that makes the button work. Place it **only once per page** (inside `<head>`, etc. Pages without a button do not need it). The second, the `<button>` = the button itself. You may place as many as you like, anywhere in the same page
- When you place 2 or more buttons in the same page, make it clear what each payment is for, with the button text or the text next to it (if you write the amount, match it to **Amount** on the store screens)
- Use the value of the button's `data-checkout-id` exactly as copied. You may change the button text (`Pay Now`)
- When pressed, the button shows `Processing...`, and **the whole page moves** to the ChainNative payment page. After paying, the customer automatically returns to the Redirect URL page
- If you later change the product name, amount or Redirect URL on the store screens, the pasted button keeps working without pasting it again (the new settings apply from the next payment)

### 2-2. For Top-up: the amount field

- The copied Snippet includes a field (`<input>`) for entering the amount, and `data-amount-input` on the button (the CSS selector of that field). When pressed, the value of that field is sent as the amount
- Next to the field, **write the currency unit (for example "USD")** (the faint text in the field disappears when the customer starts typing). You may add a label (`<label>`) for the field. Do not change the field's `id` or the button's attributes
- If the amount is less than the store's minimum amount (default: the equivalent of 10 USD) or empty, the payment does not start, and a message appears below the button (§2-6). The button can be pressed again. Even when it is empty, one request is sent to ChainNative, and the message from its answer is shown

### 2-3. The form that opens on top of the page

- When the button has `data-cn-mode="modal"` (lowercase), pressing it opens the payment screen on top of the page, without leaving the page (on PC, up to 480px wide and up to 720px high. On smartphones, the full screen)
- To close it: press ×, the Esc key, or the browser's "Back". Only one payment at a time (if another button is pressed while one is open, `Another payment is in progress.` appears below the button)
- **On a site that ChainNative has not registered, it does not open on top of the page; the whole page moves** (the button still works)

### 2-4. List of attributes (only these 9)

| Attribute | Value | Meaning |
|---|---|---|
| `data-checkout-id` | Checkout ID | Always required. If empty, nothing happens |
| `data-cn-mode` | `modal` (on top of the page), `embed` (inside the page = the Embedded Checkout - Inline integration kit. It goes on a box such as `<div>`; on a button it is the same as `modal`) | If absent, the whole page moves to the payment page. A value with capital letters such as `Modal`, an empty value, or any other value is the same as not adding it |
| `data-amount-input` | CSS selector of the amount input field | For Top-up. When pressed, the value of that field is sent as the amount |
| `data-cn-link` | Signed link | Only for Server-side payment link (§2-7) |
| `data-cn-size` | `s`, `l` (medium if not written) | Size of the button |
| `data-cn-theme` | `dark`, `light` (red if not written) | Color |
| `data-cn-shape` | `pill` (rounded corners if not written) | Shape |
| `data-cn-width` | `full` (automatic if not written) | Full width |
| `data-style` | `none` | Applies no ChainNative styling at all (button, amount field, message. Your own site's CSS applies) |

- **You cannot put an amount or an order number in an attribute**. For Fixed, the amount is the one registered in the Hosted Checkout; for Top-up, it is the amount in the `data-amount-input` field
- The payment screen (the page the customer moved to, or the screen opened on top of the page) is a ChainNative screen. Your own site's CSS does not apply to it

### 2-5. What happens after paying, and the events that reach the page

- **When the whole page moves**: after paying, the customer automatically returns to the page of the Hosted Checkout's current **Redirect URL**
- **On top of the page**: below the payment screen opened on top of the page, `Payment complete` and `Returning in 3 s`, with the buttons `Stay` and `Return now`, appear. After 3 seconds, the page automatically moves to the Redirect URL page (`Return now` = move right away / `Stay` = close the payment screen and stay on the current page)
- With the form on top of the page, your page's JavaScript can receive the following 4 events. The events reach the button and also bubble up to its parent elements. The content is in the event's `detail`

| Event | Content of `detail` | When |
|---|---|---|
| `cn-checkout:opened` | `checkoutId`, `orderId`, `mode` | When the payment screen appears inside the frame on top of the page (it does not arrive when only the frame appears. If the screen does not appear within 15 seconds, `cn-checkout:error`) |
| `cn-checkout:completed` | `checkoutId`, `orderId`, `status` (`processing` / `settled`) | When payment is finished. If you call `preventDefault()`, the page does not move to the Redirect URL |
| `cn-checkout:closed` | `checkoutId`, `orderId`, `completed` | When it closes |
| `cn-checkout:error` | `checkoutId`, `orderId`, `reason` (`timeout` / `frame-blocked`) | When it could not open (only once) |

- **Do not treat these events, or the return to the Redirect URL page, as proof of payment** (§3-1 item 1)
- To see whether a payment is done, use **Payments** › **Hosted Checkout** › **View Orders** on the store screens (**Status** `PAID` = paid)

### 2-6. Messages, when it does not open on top of the page, and CSP

| What happens | Cause | What to do |
|---|---|---|
| `Origin is not allowed for this checkout` below the button | The site of the page where the button is placed differs from the site of the Redirect URL / wrong Checkout ID | Place it on a page of the same site, or fix the Redirect URL on the store screens. Compare the Checkout ID with the copied value |
| `Checkout is not active` below the button | That Hosted Checkout is stopped (Deactivate. This cannot be undone) | Create a new one and paste the new Snippet in place of the old one |
| `amount is required for a top-up checkout` / `amount must be greater than 0` below the button | For Top-up, the amount is empty, or 0 or less | Ask the customer to enter an amount and press again |
| `Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <amount> <currency>.` below the button | The amount is less than the store's minimum amount | Ask the customer to press again with an amount at or above the minimum (for Fixed, fix the amount on the store screens) |
| `Too many requests, please try again later` below the button | Pressed too many times | Wait a little |
| `Unable to start checkout. Please try again.` below the button | A network failure, etc. | Press again |
| In the form on top of the page, **the whole page moves to the payment page** | ① ChainNative has not enabled it yet, or has not registered the site ② the page is opened at an address different from the registered site (with or without `www`, `http://` vs `https://`, and a different port are all different sites) ③ the value of `data-cn-mode` is not `modal` ④ right after registration (wait about 1 minute) | For ①, apply as in §1-1 item 4. The browser's developer screen (console) shows `[ChainNative] Embedded Checkout is not enabled for this store; opening the payment page instead.` |
| The payment screen on top of the page does not open after 15 seconds, and `The payment screen did not load.` and `Open the payment page` appear | The frame could not open | Check the site's CSP (below. Frames are not allowed) |
| Nothing happens when the button is pressed (the button does not change to `Processing...`) | The site's CSP blocks the script of the button component | Allow the script in the CSP (below) |
| On a site that sends a CSP, pressing shows `Unable to start checkout. Please try again.` | The site's CSP blocks the network request | Allow the network request in the CSP (below) |

- The message appears right below the button, and disappears on the next press
- **When the site sends a CSP**, allow the address of the `<script>` line (the part before `/hosted-checkout.js`, for example `https://checkout.chainnative.io`) for script and network requests (and also for frames, for the form on top of the page). **Allowing only the address is the simplest**. If you narrow it down to paths, use the following; network requests need 1 entry per Checkout ID (when you add or recreate a Hosted Checkout, fix the CSP too)
  - script: `/hosted-checkout.js`
  - network request (fetch): `/checkout/<Checkout ID>/invoice`
  - for the form on top of the page, frame: addresses starting with `/embed/o/`
- The button component adds `<style>` to the page. If `style-src` does not allow it, the button's styling may not apply (the button still works)

### 2-7. When you want the customer to pay on top of the page for a payment whose amount changes with each order (Server-side payment link)

- First, with the Server-side payment link integration kit, finish the part where your server creates signed links and the part that receives payment notifications
- For the button, copy the HTML in the lower section (heading `Open in a window on your site (Embedded Checkout)`) of the **How to create a payment link** window on the list row whose type is `Server-side link`. When showing the page, replace `YOUR_SIGNED_LINK` in `data-cn-link="YOUR_SIGNED_LINK"` with the signed link that your server created for that order (§4-4). **One button per order**
- If the link expires while the page stays open, that link can no longer be used to pay. Create a new link each time you show the page
- On a site that is not registered, it does not open on top of the page; the whole page moves to the link's page (the "pay" page)
- If you place a button without `data-cn-mode` for a Hosted Checkout of this type, pressing it shows `This checkout does not accept invoices from the button`
- When the site sends a CSP, also allow `/checkout/<Checkout ID>/receive-invoice` for network requests (fetch)

## 3. Rules to follow

### 3-1. Rules for the integration

1. **Do not treat the `cn-checkout:completed` event, or the return to the Redirect URL page, as proof of payment**. Do not hand over goods, rights or balance just because of these (both can be made on the customer's side). Use them to change what the screen shows or to show a thank-you message
2. **Fixed and Top-up buttons do not automatically link who paid to your own system**. It is a form where a person looks at the payment and hands over the goods or rights. When you need a system that hands them over automatically, use Server-side payment link (the Server-side payment link integration kit)
3. **Do not put the amount or the order number in attributes** (they are not read)
4. **The `<script>` line appears once per page**
5. **The site of the page where you place the button = the site of the Redirect URL** (for the form on top of the page, also the same as the site ChainNative registered). With or without `www`, `http://` vs `https://`, and a different port are all different sites
6. **Do not rewrite the value of `data-checkout-id` or the address in the `<script>` line**. Use them as copied
7. **Do not put secrets in pages**. These 3 forms have no secret

### 3-2. Protecting the server

1. **Keep the language and the site's platform (core and components) on the latest supported version**
2. **Your site holds no secret and no wallet keys**. But if someone rewrites your page, they can replace the button with something else. Protect your site's admin screens and the place where your pages are stored

## 4. Sample code

`https://checkout.chainnative.io` (the address of ChainNative in production) and `<Checkout ID>` appear with their real values in the window on the store screens. **Using exactly what you copy from the window** is the surest way.

### 4-1. Fixed (The whole page moves)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>">Pay Now</button>
```

### 4-2. Top-up (The whole page moves)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<input type="text" inputmode="decimal" id="chainnative-amount-<Checkout ID>" placeholder="Amount (USD)" /> USD
<button data-checkout-id="<Checkout ID>" data-amount-input="#chainnative-amount-<Checkout ID>">Pay Now</button>
```

- Add the unit next to the field (`USD` in the sample) yourself, to match the store currency

### 4-3. Open on top of the page (A Fixed example. For Top-up, add the same 1 line to the button)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal">Pay Now</button>
```

### 4-4. Server-side payment link on top of the page (§2-7. Your server creates the link for each order)

```html
<script src="https://checkout.chainnative.io/hosted-checkout.js"></script>

<button data-checkout-id="<Checkout ID>" data-cn-mode="modal" data-cn-link="YOUR_SIGNED_LINK">Pay Now</button>
```

## 5. How to test

Test in this order. (1) and (2) need no money.

| Step | What to do | What to check | Money |
|---|---|---|---|
| (1) | The AI checks items 1 to 9 of §6 itself (also item 11 when you use §2-7) | Whether the page HTML follows the rules | Not needed |
| (2) | A person opens the page and presses the button (does not pay) | The page moves to the payment page (for the form on top of the page, the payment screen opens on top of the page). For Top-up, a message appears for an amount less than the minimum | Not needed |
| (3) | **Before going live, pay the store's minimum amount (default: the equivalent of 10 USD) once** | After paying, the customer returns to the Redirect URL page, and **Status** in **View Orders** becomes `PAID` | What you pay arrives in your own wallet (the network fee applies). |

- (2) and (3) can be checked only on a page of the same site as the Redirect URL. The form on top of the page opens only on a site that ChainNative registered (`https://`)

## 6. Final check

When the integration work is done, do the following checks.

### Rules

- Do not mark anything "pass" just by reading the code. Take the actual finished page (the HTML the server returns), and show the results as evidence. For an HTML-only site, you may use what you serve locally as evidence
- Locally, the button component (`hosted-checkout.js`) may fail to load. In that case, for the CSP in item 9, use the CSP line and the addresses in §2-6 side by side as evidence. Do not leave tools you made for checking on the site
- Fix the items that fail, and check those items again
- For items you could not test, write "unconfirmed". Do not mark them as pass

### What to check

**Placement**

1. The finished page has the `<script>` line for `hosted-checkout.js` **only once**, and its address is exactly the same, character for character, as what the developer copied
   Evidence: the `<script>` line taken from the page HTML, and how many there are
2. The button has `data-checkout-id`, and its value is exactly the same, character for character, as what the developer copied
   Evidence: the button taken from the page HTML, and the 2 values
3. The attributes are only from the 9 in §2-4, and no amount or order number is put in an attribute
4. The site of the page where the button is placed and the site of the Redirect URL are the same (including `https://`, the name and the port)
   Evidence: the 2 addresses

**For Top-up**

5. The `data-amount-input` selector points to the one and only amount field in the page
   Evidence: the selector, and how many elements in the page match it
6. The currency unit is written next to the amount field

**For the form that opens on top of the page**

7. The button has `data-cn-mode="modal"` (lowercase)
   Evidence: the button taken from the page HTML

**After paying**

8. Where `cn-checkout:completed` is received, and on the Redirect URL page, goods, rights or balance are not handed over automatically
   Evidence: the content of the code that receives the event, and of the code of the Redirect URL page (if there is none, "none")

**Secrets and CSP**

9. The page HTML and JavaScript that your site serves contain no secret (64 hex characters) (you do not need to search inside ChainNative's `hosted-checkout.js`). When the site sends a CSP, it allows the things in §2-6
   Evidence: the search result, and the CSP line in the page's response headers (if it does not send one, "does not send")

**Server**

10. The language and site platform versions you run are supported
    Evidence: the version numbers, and the end of support for those versions (see the support period page on the official site). If you cannot connect to the outside, ask the developer; if it is not known, write "unconfirmed"

**When the customer pays on top of the page for a Server-side payment link (§2-7)**

11. Each time the page is shown, `data-cn-link` holds a new link that your server created for that order (no `YOUR_SIGNED_LINK` text left as it is, no link from a previous order, no expired link). §6 of the Server-side payment link integration kit has also been run
    Evidence: `ord`, `n` and `exp` of `data-cn-link` when the page was shown twice (you may hide `sig`), and the §6 table of the Server-side payment link integration kit

### What to output at the end

Output a table in this form (11 rows). For items that do not apply, write "does not apply": items 5 and 6 when it is not Top-up / item 7 when it does not open on top of the page / item 10 for an HTML-only site (no language running on the server) / item 11 when you do not use §2-7.

| No. | What was checked | Result (pass, fail, unconfirmed) | Evidence |
|---|---|---|---|

Below the table, you must write the following 5 lines. These are checks an AI cannot do. **The AI must not mark them "done" itself**. Write the developer's answer, and say whose answer it is (for example "done: the developer's answer. The AI has not seen it").

- Check by a person 1 (for the form on top of the page): Has ChainNative enabled Embedded Checkout and registered the site? (done / not yet / does not apply)
- Check by a person 2: Open the page and press the button. The page moves to the payment page (for the form on top of the page, the payment screen opens on top of the page. If the whole page moves, see §2-6). (done / not yet)
- Check by a person 3 (for Top-up): Enter an amount less than the minimum and press. A message appears below the button. (done / not yet / does not apply)
- Check by a person 4: Before going live, pay the store's minimum amount once, and go through until the customer returns to the Redirect URL page and **Status** in **View Orders** becomes `PAID`. The money goes into your own wallet. (done / not yet)
- Check by a person 5 (when the site sends a CSP): The updated CSP appears in the response headers of the live site. (done / not yet / does not apply)

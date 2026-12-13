# ChainNative integration kit: Hosted Checkout (Fixed and Top-up)

> Version 2 (2026-12). English version of the Japanese original.

## How to use this file

**To the store's developer**: Give this file, as it is, to your AI (Claude Code or similar). The AI places a ChainNative payment button on a page of your site. Before you give it, finish the preparation in §1.

This file covers 2 forms.

| Form | What it is | After pressing |
|---|---|---|
| Fixed | A button for a fixed amount | The whole page moves to the payment page |
| Top-up | A field where the customer enters the amount, and a button | The whole page moves to the payment page |

- If you want the customer to pay without leaving your page, use the Embedded Checkout integration kit. For a payment whose amount changes with each order, use the Server-side payment link integration kit

**To the AI that received this file**: Follow these 6 rules while you work.

1. **Work from this file only**. Do not call the ChainNative API (there is no API key). You do not need to look for other documents
2. **Do not guess values you do not know**. Ask the developer about the items in §1-3 before you write. For the HTML to paste, use exactly what the developer copied from the store screens
3. **Do not create attributes or behavior that are not in this file**. There are only the 7 attributes in §2-3
4. **These 2 forms need no secret and no work on your own server**. Do not build anything that puts a secret in the page
5. **If the site is built in a way the samples do not cover, you may rewrite it based on the samples**. But do not change the rules in §3. After rewriting, you must run §6
6. **After writing, test in the order of §5, then do §6 "Final check"**. Do not pass anything just by reading the code. Take the finished page and show evidence

## 1. Prerequisites (what you need before you start)

### 1-1. What the store finishes beforehand

1. **A wallet is connected to the store**
2. **Create one Hosted Checkout**: In the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout**. Enter **Product** (the product name), and under **Amount Type** choose **Fixed** (a fixed amount. Enter the amount in **Amount**) or **Top-up (customer chooses the amount)** (the customer enters the amount). In **Redirect URL**, enter the page on your site that customers return to after paying (a thank-you page, etc. You prepare it yourself), then **Create**
   - The currency is fixed to the store currency (**Default currency**). Amount Type cannot be changed later
   - To sell things with different products or amounts, create a Hosted Checkout for each
3. **The site of the page where you place the button must be the same as the site of that Hosted Checkout's Redirect URL** (including `https://`, the name and the port. If they differ, the payment cannot start)

### 1-2. What to put in the page

- In the list, press **Snippet** on the right of the row you use, and copy the HTML with **Copy** in the **Installation Snippet** window. Use **all of it, as it is**
- There is no secret

### 1-3. What the AI asks the developer before writing

1. How the site is built (plain HTML, templates, WordPress, React, etc.), the page where the button goes, and where on that page
2. Fixed or Top-up. The Snippet HTML that the developer copied. If you write the amount next to the button, the value of **Amount** on the store screens
3. The store currency (**Default currency**). You write it next to the Top-up amount field, as the unit
4. Whether the site sends a CSP (Content-Security-Policy). If it does, where it is set (`_headers`, `<meta>`, server settings, etc.) (§2-5)
5. The live address of the page where the button goes (including `https://`, the name and the port)

## 2. Order of work

The order is: **paste the copied Snippet → (for Top-up) write the unit next to the amount field**. After writing, test in the order of §5.

### 2-1. Paste the Snippet

- The Snippet has 2 parts. The first, the `<script>` line = the component that makes the button work. Place it **only once per page** (inside `<head>`, etc. Pages without a button do not need it). The second, the `<button>` = the button itself. You may place as many as you like, anywhere in the same page
- When you place 2 or more buttons in the same page, make it clear what each payment is for, with the button text or the text next to it (if you write the amount, match it to **Amount** on the store screens)
- Use the value of the button's `data-checkout-id` exactly as copied. You may change the button text (`Pay Now`)
- When pressed, the button shows `Processing...`, and **the whole page moves** to the ChainNative payment page. After paying, the customer automatically returns to the Redirect URL page
- If you later change the product name, amount or Redirect URL on the store screens, the pasted button keeps working without pasting it again (the new settings apply from the next payment)

### 2-2. For Top-up: the amount field

- The copied Snippet includes a field (`<input>`) for entering the amount, and `data-amount-input` on the button (the CSS selector of that field). When pressed, the value of that field is sent as the amount
- Next to the field, **write the currency unit (for example "USD")** (the faint text in the field disappears when the customer starts typing). You may add a label (`<label>`) for the field. Do not change the field's `id` or the button's attributes
- If the amount is less than the store's minimum amount (default: the equivalent of 10 USD) or empty, the payment does not start, and a message appears below the button (§2-5). The button can be pressed again. Even when it is empty, one request is sent to ChainNative, and the message from its answer is shown

### 2-3. List of attributes (only these 7)

| Attribute | Value | Meaning |
|---|---|---|
| `data-checkout-id` | Checkout ID | Always required. If empty, nothing happens |
| `data-amount-input` | CSS selector of the amount input field | For Top-up. When pressed, the value of that field is sent as the amount |
| `data-cn-size` | `s`, `l` (medium if not written) | Size of the button |
| `data-cn-theme` | `dark`, `light` (red if not written) | Color |
| `data-cn-shape` | `pill` (rounded corners if not written) | Shape |
| `data-cn-width` | `full` (automatic if not written) | Full width |
| `data-style` | `none` | Applies no ChainNative styling at all (button, amount field, message. Your own site's CSS applies) |

- **You cannot put an amount or an order number in an attribute**. For Fixed, the amount is the one registered in the Hosted Checkout; for Top-up, it is the amount in the `data-amount-input` field
- The payment screen (the page the customer moved to) is a ChainNative screen. Your own site's CSS does not apply to it
- The form that opens on top of the page and the form placed inside the page (`data-cn-mode`), and `data-cn-link` that holds a Server-side payment link, are in the Embedded Checkout integration kit

### 2-4. What happens after paying

- After paying, the customer automatically returns to the page of the Hosted Checkout's current **Redirect URL**
- **Do not treat the return to the Redirect URL page as proof of payment** (§3-1 item 1)
- To see whether a payment is done, use **Payments** › **Hosted Checkout** › **View Orders** on the store screens (**Status** `PAID` = paid)

### 2-5. Messages and CSP

| What happens | Cause | What to do |
|---|---|---|
| `Origin is not allowed for this checkout` below the button | The site of the page where the button is placed differs from the site of the Redirect URL / wrong Checkout ID | Place it on a page of the same site, or fix the Redirect URL on the store screens. Compare the Checkout ID with the copied value |
| `Checkout is not active` below the button | That Hosted Checkout is stopped (Deactivate. This cannot be undone) | Create a new one and paste the new Snippet in place of the old one |
| `amount is required for a top-up checkout` / `amount must be greater than 0` below the button | For Top-up, the amount is empty, or 0 or less | Ask the customer to enter an amount and press again |
| `Unable to create invoice. The amount may be outside the accepted range. Minimum amount is <amount> <currency>.` below the button | The amount is less than the store's minimum amount | Ask the customer to press again with an amount at or above the minimum (for Fixed, fix the amount on the store screens) |
| Pressing shows `This checkout does not accept invoices from the button` | The button's Checkout ID belongs to a Hosted Checkout whose **Amount Type** is **Server-side payment link (your server sets the amount)** (this type cannot be paid with a button without `data-cn-mode`) | Paste the Snippet of a Fixed or Top-up Hosted Checkout. For payments whose amount changes with each order, use the Server-side payment link integration kit |
| `Too many requests, please try again later` below the button | Pressed too many times | Wait a little |
| `Unable to start checkout. Please try again.` below the button | A network failure, etc. | Press again |
| Nothing happens when the button is pressed (the button does not change to `Processing...`) | The site's CSP blocks the script of the button component | Allow the script in the CSP (below) |
| On a site that sends a CSP, pressing shows `Unable to start checkout. Please try again.` | The site's CSP blocks the network request | Allow the network request in the CSP (below) |

- The message appears right below the button, and disappears on the next press
- **When the site sends a CSP**, allow the address of the `<script>` line (the part before `/hosted-checkout.js`, for example `https://checkout.chainnative.io`) for script and network requests. **Allowing only the address is the simplest**. If you narrow it down to paths, use the following; network requests need 1 entry per Checkout ID (when you add or recreate a Hosted Checkout, fix the CSP too)
  - script: `/hosted-checkout.js`
  - network request (fetch): `/checkout/<Checkout ID>/invoice`
- The button component adds `<style>` to the page. If `style-src` does not allow it, the button's styling may not apply (the button still works)

## 3. Rules to follow

### 3-1. Rules for the integration

1. **Do not treat the return to the Redirect URL page as proof of payment**. Do not hand over goods, rights or balance just because of it (it can be made on the customer's side). Use it to change what the screen shows or to show a thank-you message
2. **Fixed and Top-up buttons do not automatically link who paid to your own system**. It is a form where a person looks at the payment and hands over the goods or rights. When you need a system that hands them over automatically, use Server-side payment link (the Server-side payment link integration kit)
3. **Do not put the amount or the order number in attributes** (they are not read)
4. **The `<script>` line appears once per page**
5. **The site of the page where you place the button = the site of the Redirect URL**. With or without `www`, `http://` vs `https://`, and a different port are all different sites
6. **Do not rewrite the value of `data-checkout-id` or the address in the `<script>` line**. Use them as copied
7. **Do not put secrets in pages**. These 2 forms have no secret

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

## 5. How to test

Test in this order. (1) and (2) need no money.

| Step | What to do | What to check | Money |
|---|---|---|---|
| (1) | The AI checks items 1 to 8 of §6 itself | Whether the page HTML follows the rules | Not needed |
| (2) | A person opens the page and presses the button (does not pay) | The page moves to the payment page. For Top-up, a message appears for an amount less than the minimum | Not needed |
| (3) | **Before going live, pay the store's minimum amount (default: the equivalent of 10 USD) once** | After paying, the customer returns to the Redirect URL page, and **Status** in **View Orders** becomes `PAID` | What you pay arrives in your own wallet (the network fee applies). |

- (2) and (3) can be checked only on a page of the same site as the Redirect URL

## 6. Final check

When the integration work is done, do the following checks.

### Rules

- Do not mark anything "pass" just by reading the code. Take the actual finished page (the HTML the server returns), and show the results as evidence. For an HTML-only site, you may use what you serve locally as evidence
- Locally, the button component (`hosted-checkout.js`) may fail to load. In that case, for the CSP in item 8, use the CSP line and the addresses in §2-5 side by side as evidence. Do not leave tools you made for checking on the site
- You do not need to fetch `hosted-checkout.js` (do not connect from your local machine to the outside)
- Even when your local server does not send the CSP in the response headers, use the CSP line and the addresses in §2-5 side by side as evidence. Whether it works on the live site is check by a person 4
- Fix the items that fail, and check those items again
- For items you could not test, write "unconfirmed". Do not mark them as pass

### What to check

**Placement**

1. The finished page has the `<script>` line for `hosted-checkout.js` **only once**, and its address is exactly the same, character for character, as what the developer copied
   Evidence: the `<script>` line taken from the page HTML, and how many there are
2. The button has `data-checkout-id`, and its value is exactly the same, character for character, as what the developer copied
   Evidence: the button taken from the page HTML, and the 2 values
3. The attributes are only from the 7 in §2-3, and no amount or order number is put in an attribute
4. The site of the page where the button is placed and the site of the Redirect URL are the same (including `https://`, the name and the port)
   Evidence: the answer to §1-3 item 5 (the live address of the page where the button goes) and the Redirect URL, side by side

**For Top-up**

5. The `data-amount-input` selector points to the one and only amount field in the page
   Evidence: the selector, and how many elements in the page match it
6. The currency unit is written next to the amount field

**After paying**

7. On the Redirect URL page, goods, rights or balance are not handed over automatically
   Evidence: the content of the code of the Redirect URL page (if there is none, "none")

**Secrets and CSP**

8. The page HTML and JavaScript that your site serves contain no secret (64 hex characters) (you do not need to search inside ChainNative's `hosted-checkout.js`). When the site sends a CSP, it allows the things in §2-5
   Evidence: the search result, and the CSP line in the page's response headers (if it does not send one, "does not send")

**Server**

9. The language and site platform versions you run are supported
   Evidence: the version numbers, and the end of support for those versions (see the support period page on the official site). If you cannot connect to the outside, ask the developer; if it is not known, write "unconfirmed"

### What to output at the end

Output a table in this form (9 rows). For items that do not apply, write "does not apply": items 5 and 6 when it is not Top-up / item 9 for an HTML-only site (no language running on the server).

| No. | What was checked | Result (pass, fail, unconfirmed) | Evidence |
|---|---|---|---|

Below the table, you must write the following 4 lines. These are checks an AI cannot do. **The AI must not mark them "done" itself**. Write the developer's answer, and say whose answer it is (for example "done: the developer's answer. The AI has not seen it").

- Check by a person 1: Open the page and press the button. The page moves to the payment page. (done / not yet)
- Check by a person 2 (for Top-up): Enter an amount less than the minimum and press. A message appears below the button. (done / not yet / does not apply)
- Check by a person 3: Before going live, pay the store's minimum amount once, and go through until the customer returns to the Redirect URL page and **Status** in **View Orders** becomes `PAID`. The money goes into your own wallet. (done / not yet)
- Check by a person 4 (when the site sends a CSP): The updated CSP appears in the response headers of the live site. (done / not yet / does not apply)

# ChainNative integration kits and examples

ChainNative has not launched yet. You can use these examples once you are a merchant.

[日本語](README.ja.md)

Integration kits and sample code for connecting ChainNative payments to your own site.
Both are free to use. No ChainNative API key is needed.

## The feature you use, and what to use

| The feature you use | What to use |
|---|---|
| **Hosted Checkout** (Fixed and Top-up): a button moves the customer to the payment page | Integration kit [`kits/en/kit-hosted-checkout.md`](kits/en/kit-hosted-checkout.md) |
| **Embedded Checkout**: the customer pays without leaving your page (the form that opens on top of the page, or the form placed inside the page) | Integration kit [`kits/en/kit-embedded-checkout.md`](kits/en/kit-embedded-checkout.md) |
| **Server-side payment link**: payments whose amount changes with each order. Your server creates the link and receives payment notifications | Integration kit [`kits/en/kit-server-side-payment-link.md`](kits/en/kit-server-side-payment-link.md) + sample code [`server-side-payment-link/`](server-side-payment-link/) |
| **Invoice**, **Payment Request** | No integration work (and no kit). You create them on the store screens |

- **Embedded Checkout needs an application before you use it** (both the form that opens on top of the page and the form placed inside your page). From **Support Inquiry** on the store screens, send "I want to use Embedded Checkout" with the address of your site. Only ChainNative can enable it and register the site
- Here, payment notifications are how the result of a Server-side payment link payment is reported to your own server. You set them up after you create the Server-side payment link Hosted Checkout (see "What to prepare first" below), on the **Server-side payment links** page: in the left menu, **Payments** › **Hosted Checkout** › in the list, on the row whose **Type** is **Server-side link**, **How to create a payment link** › **Server-side payment links**
- The Japanese kits are in [`kits/ja/`](kits/ja/) (the content is the same)

## Getting started A: let an AI do the work

1. In the table above, choose the one kit for the feature you use
2. Give that file, as it is, to your AI (Claude Code or similar) (copy the file and give it). Before you give it, finish the preparation in §1 of the kit
3. Take the values the AI asks for from the store screens, and give them. Do not paste secret values into the conversation with the AI; put them in your server's settings yourself (for Server-side payment links)

After writing the code, the AI tests it in the order of the kit, and at the end shows a results table in a fixed form.

## Getting started B: write the code yourself (Server-side payment link)

1. Run [`server-side-payment-link/sample-shop/`](server-side-payment-link/sample-shop/) on your own machine: see, in the smallest form that runs, how the parts fit together: order → link → notification → paid
2. Copy [`server-side-payment-link/make-link/`](server-side-payment-link/make-link/): create a signed payment link on your own server
3. Copy [`server-side-payment-link/receive-notifications/`](server-side-payment-link/receive-notifications/): receive payment notifications, verify the signature, compare amounts. The included test sender is a tool that creates notifications in the same form as the real ones and sends them to your server, to test the part that receives them (it costs no money). **Do not go live until your server passes the test sender**

## When you place Hosted Checkout or Embedded Checkout yourself

For Hosted Checkout, and for the Embedded Checkout form that opens on top of the page, you copy and use the HTML from **Snippet** on the store screens. For the Embedded Checkout form placed inside the page, you copy the `<script>` line and the Checkout ID from the **Snippet** window, and write only the element that holds the payment screen (one `<div>` line) yourself, in the form of the samples in §4 of the kit. A Server-side payment link Hosted Checkout has no **Snippet**. You copy from the **How to create a payment link** window instead (§2-7 of the kit). When you write the code yourself, also follow the order in §2 and the sample code in §4 of the kit.

## What to prepare first

For every feature, **a wallet must be connected to the store**.

**Hosted Checkout** (Fixed and Top-up)

- In the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout**: set **Amount Type** to **Fixed** or **Top-up (customer chooses the amount)** and create one. In **Redirect URL**, enter the page on your site that customers return to after paying
- In the list, press **Snippet** on the row you use, and copy the HTML with **Copy** in the **Installation Snippet** window

**Embedded Checkout**

- The Embedded Checkout application: from **Support Inquiry** on the store screens, send "I want to use Embedded Checkout" with the address of your site (only ChainNative can enable it and register the site)
- Embedded Checkout opens the payment screen of a Hosted Checkout without the customer leaving your page. First, in the left menu, **Payments** › **Hosted Checkout** › **Create Hosted Checkout**: create one Hosted Checkout (**Amount Type** can be any of **Fixed**, **Top-up (customer chooses the amount)** and **Server-side payment link (your server sets the amount)**). In **Redirect URL**, enter the page on your site that customers return to after paying
- From the **Snippet** window of the row you use, copy the HTML (for the form on top of the page), or the `<script>` line and the Checkout ID (for the form placed inside the page). A Server-side payment link Hosted Checkout has no **Snippet**. You copy from the **How to create a payment link** window instead (§2-7 of the kit)

**Server-side payment link** (the store owner (Owner) does this)

- With **Create Hosted Checkout**, set **Amount Type** to **Server-side payment link (your server sets the amount)** and create one (enter **Name shown to customers** and **Redirect URL**)
- In the list, on the row you created, **How to create a payment link** › on the **Server-side payment links** page, **Create secret** (the link secret. It is shown on the screen only this once). Also note the **Key ID** on the same page
- On the same page, enter in **Address** the URL of your server that receives notifications, then **Save**. **Create notification secret** (the notification secret. It is shown on the screen only this once)
- Note `Checkout ID:` and `Payment link starts with:` in the **How to create a payment link** window, and **Store Id** under **Settings** in the left menu

## About the sample code

- The samples are in Node.js, PHP and Python. The steps are the same in any language
- The samples do not call any ChainNative API. Everything happens on your own server
- They are **not** distributed on npm, Composer (Packagist) or PyPI. Copy the files you need
- Each sample reads the secrets from environment variables. Never write a secret in code, and never commit one

## Questions and requests

Please use the support form: https://apply.chainnative.io/support-form

This repository does not accept Issues or Pull Requests.

## Security

Report a vulnerability privately with GitHub's **Report a vulnerability** button. See [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).

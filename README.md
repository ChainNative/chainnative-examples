# ChainNative examples

ChainNative has not launched yet. You can use these examples once you are a merchant.

[日本語](README.ja.md)

Sample code for **Server-side payment links** and **Payment notifications** of ChainNative.
It is the same code as in the ChainNative Server-side payment link integration kit, put into files so that you can copy it.

| Directory | What it is |
|---|---|
| [`payment-link/`](payment-link/) | Create a signed payment link on your own server (Node.js, PHP, Python) |
| [`payment-notifications/`](payment-notifications/) | Receive Payment notifications: verify the signature, compare amounts (Node.js, PHP, Python), and the test sender |
| [`sample-shop/`](sample-shop/) | A small shop that runs (Node.js + Express): order → link → notification → paid |
| [`kits/`](kits/) | The integration kits (English and Japanese), to give to your own AI |

- If you let an AI do the work, give an integration kit from [`kits/`](kits/) to your own AI (free; no API key needed). If you write the code by hand, copy the samples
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

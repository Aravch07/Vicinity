# Vicinity

Open dist/index.html directly for the complete offline storefront. No packages required. Run node test.cjs for the offline smoke tests. Login fields intentionally stay disabled until the server responds on HTTPS. The bag is local to each browser. Prices, names and copy are samples. Live payments, email verification and password recovery are disabled.

## Razorpay test checkout

Vicinity already uses Razorpay Payment Links. No install or code edit is needed. The deployed site accepts test keys only. Anyone signed in can try the test flow once it is enabled.

1. In the [Razorpay dashboard](https://dashboard.razorpay.com/), select **Test Mode**. Open **Account & Settings > API Keys** and generate a test pair. [Key instructions](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)
2. Open [Vicinity environment variables](https://vercel.com/uni-321d/vicinity/settings/environment-variables). Add the two values below to **Production**. This selects the existing site with Neon access. The Razorpay keys must still be test keys. Mark the secret as sensitive.
3. Open [Vicinity deployments](https://vercel.com/uni-321d/vicinity/deployments) and redeploy the current production release. Keep the existing domain so the payment return URL works.

| Vercel variable | Value |
| --- | --- |
| `RAZORPAY_KEY_ID` | Test Key ID starting with `rzp_test_` |
| `RAZORPAY_KEY_SECRET` | Matching test Key Secret |

Keep keys out of GitHub, browser code and chat. To turn checkout off again, remove both variables and redeploy.

### Test the connection

Sign in at [Vicinity](https://vicinity-gamma.vercel.app/login.html), add a perfume and open **Bag > Checkout**. Use fictional delivery details. Complete a simulated payment and look for **Paid** under [Orders](https://vicinity-gamma.vercel.app/orders.html). If you close the payment page early, use **Check payment status**. The server checks Razorpay directly on return or when you press this button. Shipping updates are manual.

If checkout still says it is awaiting connection, check the variable names, test prefix and deployment date. If the form appears but payment creation fails, check the key pair and Payment Links access. The form alone does not validate the credentials.

Run `node orders.test.cjs` for offline checks with simulated responses. This does not contact Razorpay or test your keys. Live payments require separate implementation and merchant activation.

## Production and remaining setup

Storefront deployed at https://vicinity-gamma.vercel.app using the Vercel API. Vicinity account registration and login are live.

1. Source repository https://github.com/Aravch07/Vicinity on main. The gh-pages branch contains the static showcase only.
2. Vercel team Uni (uni-321d), project vicinity. The existing Vercel project uses direct uploads. Link only this repository after authorization. Use Other, project root, no install, node campaign.mjs, output dist. API functions live in api/. Import may immediately deploy. Confirm hosting plan eligibility for commercial use before launch.
3. Production uses a dedicated Neon Free database in Singapore. Vercel supplies the sensitive DATABASE_URL only in production. The migration in schema.sql has been applied. Registration, duplicate registration rejection, session persistence, sign-out, incorrect password rejection and login passed on the live storefront. The temporary test user was removed. Use a separate test branch for previews. Test on HTTPS with a disposable account. Schedule cleanup of expired sessions and limits. Add email verification and account recovery before accepting real customers.
4. Optional Higgsfield campaign video. Provide HF_API_KEY_ID and HF_API_KEY_SECRET as protected build secrets and HF_REQUEST_ID for an approved completed MP4 with video.url. Build retrieves it for public display under Our Story. No generation or uploads occur. Leave unset for the still photography version.
5. GitHub Pages uses the root of gh-pages. Only publish public storefront assets there. Direct account links to the Vercel production origin.

## Offline build and checks

Use Node 24 from the repository root. Run node test.cjs, node checks.cjs and node pack.cjs. The last command writes a standalone Vicinity-3D.html one directory above this project. Only the full source includes the API and account pages. Tests use simulated DOM, database and email transports. They do not validate actual browser layout, provider access or delivery.

## Transactional email (disabled)

The welcome hook runs after successful account creation. The server-only order handler in lib/mail.js is reserved for a future trusted checkout confirmation. Never call it from the shopping bag or trust totals from a browser. Its notify function expects kind "order", stable id, email, order number, status "confirmed", items with name, qty and integer paise per unit, and totalPaise matching the items. Use it only for paid orders. Add a durable delivery queue and reconcile delivery failures before launch.

Vercel's default vercel.app host is for browsing. Use a separately controlled sending domain or subdomain. Complete Resend DNS verification including SPF and DKIM first. After separate approval, set server-only RESEND_VERIFIED_DOMAIN to the verified domain, RESEND_FROM to a monitored address on that exact domain and RESEND_API_KEY to a restricted sending key. VICINITY_EMAIL_ENABLED must be explicitly set to true to activate sending. Keep it unset on previews and during tests. No live configuration is included.

## Additional sign-in methods

Google Identity Services uses GOOGLE_CLIENT_ID on Vercel production, with https://vicinity-gamma.vercel.app as its JavaScript origin. The server validates the signed ID token against Google's keys and a browser challenge. Social identities are keyed by provider and subject. Matching emails never automatically link to password accounts.

Apple remains off. An eligible app, associated Services ID, Apple domain configuration and return URL https://vicinity-gamma.vercel.app/login.html are prerequisites. Test with Apple before rollout. Set APPLE_SERVICE_ID only when ready.

SMS is disabled. The Twilio Verify adapter uses TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE_SID. Do not enable VICINITY_SMS_ENABLED without provider configuration, fraud controls, destination restrictions and authorization for costs. The provider tests use mock delivery only. Run node providers.test.cjs to test local verification.

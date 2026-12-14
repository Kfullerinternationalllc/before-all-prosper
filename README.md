# BEFORE ALL PROSPER

Storefront for K Fuller International Inc. Static HTML/CSS/JavaScript is served by a Cloudflare Worker with a D1 order database.

- Deployment guide: [DEPLOY.md](DEPLOY.md)
- Browser assets: `public/`
- Worker API: `src/index.js`
- Database migration: `migrations/`

The opening Collectible Figures catalog is maintained server-side. Prices submitted by browsers are not trusted. Temporary CSS artwork is used until product photos are supplied.

Local delivery is limited to Little Rock and North Little Rock. Delivery is $5 for orders below $75 and free at $75 or more. Stripe Checkout collects US shipping address and phone details. Verified webhooks confirm payment and determine whether the address city is eligible for fulfillment.

Set Stripe keys and the admin token as Cloudflare Worker secrets. Never commit credentials or expose them in browser code. The private order console is at `/admin.html`.

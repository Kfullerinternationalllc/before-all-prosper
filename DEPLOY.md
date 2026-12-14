# Deploying BEFORE ALL PROSPER

## Create and bind D1
Create a database named `before-all-prosper-orders`:
```sh
npx wrangler d1 create before-all-prosper-orders
```
Replace the placeholder database ID in `wrangler.jsonc` with the returned ID, then apply the schema:
```sh
npx wrangler d1 migrations apply before-all-prosper-orders --remote
```

## Configure secrets
```sh
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put ADMIN_TOKEN
```
Use a restricted Stripe API key with the required Checkout permissions where possible. Configure a Stripe webhook at `https://YOUR-DOMAIN/api/stripe-webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`. Store its signing secret as `STRIPE_WEBHOOK_SECRET`. Test the complete flow with Stripe test credentials and test webhook events before switching to live credentials.

## Preview and deploy
```sh
npx wrangler dev
npx wrangler deploy
```
Do not deploy until the D1 ID, migration, secrets, webhook, and admin token are configured. For local testing, use a local `.dev.vars` file with test-only values; never commit it.

## Order operations
Visit `/admin.html` and enter the `ADMIN_TOKEN` to view orders and update fulfillment. Payment status is confirmed by signed Stripe webhooks, not by the browser success page.

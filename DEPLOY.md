# Deploying BEFORE ALL PROSPER

This repository is a no-build static site. Wrangler serves the files in `public/`.

## Cloudflare Workers

Use the repository root as the project directory and run:

```sh
npx wrangler deploy
```

`wrangler.jsonc` points Wrangler to the static assets directory. No build command or output directory is required. In a connected Cloudflare project, set the deploy command to `npx wrangler deploy`.

## Local preview

```sh
npx wrangler dev
```

## Before launch

The current page is a pre-launch landing page; it does not yet connect to Supabase or collect orders. Add the approved catalog and backend configuration before enabling storefront functionality. Online payments remain disabled until legal and payment-provider approvals are complete. Never put a Supabase `service_role` key or other secret in client-side files.

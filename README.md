# BEFORE ALL PROSPER
Storefront for BEFORE ALL PROSPER, a brand of K Fuller International Inc.

Static front end (HTML/CSS/JS modules, no build step) + Supabase (Postgres, Auth, Storage). Deploy on Vercel or Netlify.

- Setup and launch steps: [DEPLOY.md](DEPLOY.md)
- Database: `supabase/schema.sql`
- Order email function: `supabase/functions/notify-order`
- Config: `config.js` (public values only; never commit service_role or API keys)

Online payments are disabled until legal and payment-provider approvals are complete.

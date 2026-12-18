# Checkout setup

Set these variables in the DreamForge website host. Use `.env.local` for local development.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL shared with PrintDesk Pro. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key from that Supabase project. Existing installations can use `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `SUPABASE_SECRET_KEY` | The same project’s server-only secret key for checkout. `SUPABASE_SERVICE_ROLE_KEY` also works. Keep it out of all `NEXT_PUBLIC_` variables. |

Restart the dev server after updating `.env.local`. Set the public variables before building the hosted website. The website host must run Next.js route handlers for checkout.

STL prices are estimated instantly in the visitor's browser from the workshop's OrcaSlicer presets (Ender-5 Pro, Creality Generic PLA). The constants and rates live in `src/lib/printEstimate.ts`; adjust them there if the printer or presets change. Models bigger than the 220 × 220 × 300 mm bed, and 3MF, OBJ and STEP files, go through manual review.

Run `supabase_checkout_migration.sql` once in the shared Supabase project. It adds any missing website order fields and creates the private `website-order-models` bucket. It does not change the existing order access policies. For a production smoke test, use a staging project or explicitly identifiable test order. When checkout succeeds, PrintDesk Pro receives a pending `website_order` through `public.orders`. Staff can find the private bucket and object path in the order notes. Shop prices are read from the current catalogue at checkout, and orders that include customized prints are priced after review.

# Quote and checkout setup

Set these variables in the DreamForge website host. Use `.env.local` for local development.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_QUOTE_API_URL` | `https://` followed by the OrcaSlicer Railway service’s `RAILWAY_PUBLIC_DOMAIN`. Use the service origin, since the website appends `/api/quote/slice`. |
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL shared with PrintDesk Pro. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key from that Supabase project. Existing installations can use `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `SUPABASE_SECRET_KEY` | The same project’s server-only secret key for checkout. `SUPABASE_SERVICE_ROLE_KEY` also works. Keep it out of all `NEXT_PUBLIC_` variables. |

Restart the dev server after updating `.env.local`. Set the public variables before building the hosted website. The website host must run Next.js route handlers for checkout.

On the slicer service, set `CORS_ORIGINS` to `https://www.dreamforge.tech`. For local testing, add `http://localhost:3000` to the comma-separated list. The website tries a direct browser upload first, with a same-origin Next.js relay if the browser cannot reach Railway. The relay is subject to the website host’s request size and duration limits. Leave `QUOTE_API_TOKEN` unset for this integration. Check the service’s `/health` and `/ready` endpoints before testing an STL. The website shows a browser estimate when the slicer is unavailable. 3MF, OBJ and STEP pricing goes through manual review.

Run `supabase_checkout_migration.sql` once in the shared Supabase project. It adds any missing website order fields and creates the private `website-order-models` bucket. It does not change the existing order access policies. For a production smoke test, use a staging project or explicitly identifiable test order. When checkout succeeds, PrintDesk Pro receives a pending `website_order` through `public.orders`. Staff can find the private bucket and object path in the order notes. Shop prices are read from the current catalogue at checkout, and orders that include customized prints are priced after review.

-- Run against the Supabase project shared with PrintDesk Pro.
alter table public.orders
  add column if not exists customer_phone text,
  add column if not exists customer_email text,
  add column if not exists delivery_address text,
  add column if not exists order_mode text,
  add column if not exists quoted_price numeric not null default 0;

insert into storage.buckets (id, name, public, file_size_limit)
values ('website-order-models', 'website-order-models', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

-- Delivery dates chosen at checkout (queue-based scheduling, src/lib/schedule.ts).
-- due_date (already used by PrintDesk) = the customer's "need it by"; earliest_date = "deliver no earlier than".
alter table public.orders
  add column if not exists due_date date,
  add column if not exists earliest_date date;

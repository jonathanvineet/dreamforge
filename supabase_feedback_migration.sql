-- Run once in the Supabase project shared by DreamForge and PrintDesk Pro. Safe to run again.
-- Customer feedback from the website's /feedback page.
--
-- To show an entry on the website: publish it on PrintDesk Pro's Feedback page (it sets published to true).
-- That is only possible for entries whose author allowed it (may_publish).
begin;

create table if not exists public.website_feedback (
  id           uuid primary key,
  created_at   timestamptz not null default now(),
  name         text not null check (char_length(name) between 2 and 100),
  organisation text check (char_length(organisation) <= 150),
  email        text check (char_length(email) <= 254),
  service      text check (char_length(service) <= 60),
  rating       smallint not null check (rating between 1 and 5),
  message      text not null check (char_length(message) between 10 and 1000),
  may_publish  boolean not null default false,
  published    boolean not null default false,
  constraint website_feedback_needs_consent check (not published or may_publish)
);

-- No policies on purpose: only the website's server and PrintDesk's gateway (service role) can read or write.
alter table public.website_feedback enable row level security;

create index if not exists website_feedback_published_idx
  on public.website_feedback (created_at desc) where published;

commit;

notify pgrst, 'reload schema';

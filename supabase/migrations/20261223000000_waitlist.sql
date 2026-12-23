-- Glint waitlist. Lives in the existing MT Supabase project.
-- Only the server (Netlify Function, service role key) reads or writes this table.
-- RLS is on with no policies, so the public anon key can do nothing here.

create table if not exists public.waitlist (
  id              uuid primary key default gen_random_uuid(),
  email           text not null,
  os              text not null check (os in ('ios', 'android')),
  primary_line    text not null,
  other_lines     text[] not null default '{}',
  ride_times      text[] not null default '{}',
  source          text,
  news_opt_in     boolean not null default false,
  consent_at      timestamptz not null default now(),
  ref_code        text not null unique,
  referred_by     text,
  utm_source      text,
  utm_medium      text,
  utm_campaign    text,
  status          text not null default 'waitlisted'
                  check (status in ('waitlisted', 'selected', 'invited', 'activated', 'active', 'completed', 'removed', 'unsubscribed')),
  group_id        text,
  invited_at      timestamptz,
  activated_at    timestamptz,
  confirmation_sent_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- One row per email, case-insensitive
create unique index if not exists waitlist_email_lower_idx on public.waitlist (lower(email));
create index if not exists waitlist_status_idx on public.waitlist (status);
create index if not exists waitlist_primary_line_idx on public.waitlist (primary_line);

alter table public.waitlist enable row level security;

create or replace function public.waitlist_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists waitlist_touch_updated_at on public.waitlist;
create trigger waitlist_touch_updated_at
  before update on public.waitlist
  for each row execute function public.waitlist_touch_updated_at();

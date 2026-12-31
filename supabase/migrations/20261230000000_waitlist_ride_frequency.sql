-- How often someone rides, from the sign-up form. Run this in the Supabase SQL Editor.
-- most = most days, some = a few days a week, less = less often. Empty for anyone who joined before the question existed.

alter table public.waitlist
  add column if not exists ride_frequency text
  check (ride_frequency in ('most', 'some', 'less'));

notify pgrst, 'reload schema';

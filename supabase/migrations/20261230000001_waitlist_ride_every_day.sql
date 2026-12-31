-- Adds "Every day" to the choices for how often someone rides. Run this in the Supabase SQL Editor.
-- daily = every day, most = most days, some = a few days a week, less = less often.

alter table public.waitlist
  drop constraint if exists waitlist_ride_frequency_check;

alter table public.waitlist
  add constraint waitlist_ride_frequency_check
  check (ride_frequency in ('daily', 'most', 'some', 'less'));

notify pgrst, 'reload schema';

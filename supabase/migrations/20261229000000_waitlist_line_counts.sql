-- How many people on the waitlist ride each line, by how they ranked it.
-- 1st choice = primary_line. 2nd and 3rd = other_lines, in the order they were picked.
-- Counts only, no emails. Read it in the SQL Editor: select * from waitlist_line_counts;

create or replace view public.waitlist_line_counts
with (security_invoker = true) as
select
  pick.line,
  count(*) filter (where pick.rank = 1) as rank_1,
  count(*) filter (where pick.rank = 2) as rank_2,
  count(*) filter (where pick.rank = 3) as rank_3,
  count(*)                              as riders,
  count(*) filter (where w.os = 'ios')     as iphone,
  count(*) filter (where w.os = 'android') as android
from public.waitlist w
cross join lateral unnest(array[w.primary_line] || w.other_lines) with ordinality as pick(line, rank)
where w.status = 'waitlisted'
group by pick.line
order by rank_1 desc, riders desc, pick.line;

-- The public keys get nothing, same as the table
revoke all on public.waitlist_line_counts from public, anon, authenticated;
grant select on public.waitlist_line_counts to service_role;

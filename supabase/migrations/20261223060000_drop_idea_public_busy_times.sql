-- 1. Drop the stray `idea` column (added outside migrations). Tattoo ideas live in `tattoo_idea`.
-- 2. Let the website read which times are taken, and nothing else.
--    reserved_periods becomes SECURITY DEFINER so the public (anon) key can call it without any
--    access to the table itself: it returns only start/end times, never names, emails or phones.
--    The window is capped so it can't be used to dump the whole diary in one call.

alter table public.reservations drop column if exists idea;

create or replace function public.reserved_periods(p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql stable
security definer
set search_path = public
as $$
begin
  if p_to <= p_from or p_to - p_from > interval '7 days' then
    raise exception 'window must be between 0 and 7 days' using errcode = '22023';
  end if;
  return query
    select r.starts_at, r.ends_at
    from public.reservations r
    where r.status in ('pending', 'confirmed')
      and r.slot && tstzrange(p_from, p_to, '[)')
    order by r.starts_at;
end $$;

revoke all on function public.reserved_periods(timestamptz, timestamptz) from public;
grant execute on function public.reserved_periods(timestamptz, timestamptz) to anon, service_role;

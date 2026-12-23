-- Scar & Stories: appointment reservations (see scar-stories-n8n-appointment-guide.pdf, section 4).
-- Run once in the Supabase SQL editor, or with `supabase db push` if you use the Supabase CLI.
-- Only n8n touches this table, using the service_role key. The website never talks to Supabase directly.

create extension if not exists btree_gist;

create table if not exists public.reservations (
  id                uuid primary key default gen_random_uuid(),
  reference         text not null unique default ('SS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  request_id        uuid unique,                       -- idempotency key sent by the website
  name              text not null check (char_length(name) between 2 and 100),
  email             text not null check (char_length(email) between 3 and 200 and email like '%_@_%._%'),
  phone             text not null check (char_length(phone) between 7 and 30),
  style             text not null check (char_length(style) <= 50),
  placement         text not null check (char_length(placement) <= 50),
  tattoo_idea       text not null check (char_length(tattoo_idea) between 20 and 3000),
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  slot              tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  status            text not null default 'pending'
                    check (status in ('pending', 'confirmed', 'rejected', 'expired', 'cancelled')),
  calendar_event_id text,                              -- Google Calendar event, for updates or cancellation
  expires_at        timestamptz not null default now() + interval '4 days', -- pending hold lifetime
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint reservations_time_order check (ends_at > starts_at),
  -- The real double-booking guard: two live reservations can never overlap, even if two requests
  -- arrive at the same moment. A plain "is it free?" check before inserting is not enough.
  constraint reservations_no_overlap exclude using gist (slot with &&) where (status in ('pending', 'confirmed'))
);

create index if not exists reservations_starts_at_idx on public.reservations (starts_at);
create index if not exists reservations_pending_expiry_idx on public.reservations (expires_at) where status = 'pending';

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists reservations_touch on public.reservations;
create trigger reservations_touch before update on public.reservations
  for each row execute function public.touch_updated_at();

-- Lock the table down: RLS on with no policies means the public anon key gets nothing.
-- n8n uses the service_role key, which bypasses RLS.
alter table public.reservations enable row level security;
revoke all on public.reservations from anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- RPCs for n8n (call via HTTP: POST {SUPABASE_URL}/rest/v1/rpc/<name> with the service_role key)
-- ---------------------------------------------------------------------------------------------

-- Workflow 2: reserve a slot atomically.
-- Returns {"result": "created" | "duplicate" | "slot_taken", "reservation": {...} | null}
-- so n8n can branch with an IF/Switch node instead of catching database errors.
create or replace function public.reserve_slot(
  p_request_id uuid,
  p_name text, p_email text, p_phone text,
  p_style text, p_placement text, p_tattoo_idea text,
  p_starts_at timestamptz, p_ends_at timestamptz
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  r public.reservations;
begin
  -- same request retried (double click, webhook retry): hand back the original, do nothing new
  if p_request_id is not null then
    select * into r from public.reservations where request_id = p_request_id;
    if found then
      return jsonb_build_object('result', 'duplicate', 'reservation', to_jsonb(r));
    end if;
  end if;

  if p_starts_at <= now() then
    raise exception 'starts_at is in the past' using errcode = '22023';
  end if;

  begin
    insert into public.reservations (request_id, name, email, phone, style, placement, tattoo_idea, starts_at, ends_at)
    values (p_request_id, trim(p_name), lower(trim(p_email)), trim(p_phone), p_style, p_placement, trim(p_tattoo_idea), p_starts_at, p_ends_at)
    returning * into r;
  exception
    when exclusion_violation then
      return jsonb_build_object('result', 'slot_taken', 'reservation', null);
    when unique_violation then
      -- lost a race with an identical retry
      select * into r from public.reservations where request_id = p_request_id;
      return jsonb_build_object('result', 'duplicate', 'reservation', to_jsonb(r));
  end;

  return jsonb_build_object('result', 'created', 'reservation', to_jsonb(r));
end $$;

-- Workflow 1: busy periods from the database for a time window (no customer details).
create or replace function public.reserved_periods(p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable
set search_path = public
as $$
  select starts_at, ends_at
  from public.reservations
  where status in ('pending', 'confirmed')
    and slot && tstzrange(p_from, p_to, '[)')
  order by starts_at;
$$;

-- Workflow 3: approve / reject. Only moves a pending reservation, so retries are harmless.
-- Returns the updated row, or null if it wasn't pending (already handled).
create or replace function public.set_reservation_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  r public.reservations;
begin
  if p_status not in ('confirmed', 'rejected', 'cancelled') then
    raise exception 'status must be confirmed, rejected or cancelled' using errcode = '22023';
  end if;
  update public.reservations set status = p_status
  where id = p_id and status = 'pending'
  returning * into r;
  return case when found then to_jsonb(r) else null end;
end $$;

-- Workflow 4: expire stale pending holds. Returns the expired rows so n8n can delete their
-- calendar events. Running it twice in a row expires nothing the second time.
create or replace function public.expire_pending_reservations()
returns setof public.reservations
language sql
set search_path = public
as $$
  update public.reservations set status = 'expired'
  where status = 'pending' and expires_at < now()
  returning *;
$$;

-- Only the service role (n8n) may call these.
revoke all on function public.reserve_slot(uuid, text, text, text, text, text, text, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.reserved_periods(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.set_reservation_status(uuid, text) from public, anon, authenticated;
revoke all on function public.expire_pending_reservations() from public, anon, authenticated;
grant execute on function public.reserve_slot(uuid, text, text, text, text, text, text, timestamptz, timestamptz) to service_role;
grant execute on function public.reserved_periods(timestamptz, timestamptz) to service_role;
grant execute on function public.set_reservation_status(uuid, text) to service_role;
grant execute on function public.expire_pending_reservations() to service_role;

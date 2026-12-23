-- Approve/reject links in the artist's email are opened in a browser, which can't send a secret header.
-- Each reservation gets its own unguessable token instead; the n8n admin workflow only acts when the
-- link's token matches the row. Only service_role (n8n) can read it; the public reserved_periods RPC
-- never returns it.

alter table public.reservations
  add column if not exists admin_token uuid not null default gen_random_uuid();

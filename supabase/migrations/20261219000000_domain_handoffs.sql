-- Moving to a new domain: one-time codes that carry a session and this browser's storage from
-- the old address to the new one (src/lib/domain-move.ts, src/lib/handoff-crypto.ts).
--
-- id is a hash of the code; payload is sealed with a key derived from the code, so a row reveals
-- nothing without the code. A row lives 2 minutes: the claim deletes it, and whatever is left
-- unclaimed is deleted on the next hand-over and by the cron job below.
--
-- Only the server touches it, with the secret key: RLS on, no policies, no grants to API roles.

create table public.domain_handoffs (
  id text primary key check (id ~ '^[0-9a-f]{64}$'),
  payload text not null check (length(payload) < 200000),
  expires_at timestamptz not null default now() + interval '2 minutes',
  created_at timestamptz not null default now()
);

alter table public.domain_handoffs enable row level security;
revoke all on public.domain_handoffs from public, anon, authenticated;

create index domain_handoffs_expires_at on public.domain_handoffs (expires_at);

select cron.schedule('domain-handoffs-cleanup', '*/5 * * * *', $$delete from public.domain_handoffs where expires_at < now()$$);

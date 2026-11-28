-- 0030: the Crawler GitHub App's settings, created with ONE CLICK from /admin/github (GitHub's
-- "app manifest" flow), so nobody has to copy secrets into Vercel by hand.
-- One row. The client secret and private key are stored ENCRYPTED by the web server (AES-256-GCM
-- with CREDENTIALS_KEY, src/lib/crypto.ts), and the table itself is service-role only: RLS on, no
-- policies, all privileges revoked from browsers.
create table if not exists public.github_app_config (
  id smallint primary key default 1 check (id = 1),
  app_id bigint not null,
  slug text not null check (length(slug) between 1 and 100),
  client_id text not null check (length(client_id) between 1 and 100),
  client_secret_enc text not null,
  private_key_enc text not null,
  html_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.github_app_config enable row level security;
revoke all on public.github_app_config from public, anon, authenticated;

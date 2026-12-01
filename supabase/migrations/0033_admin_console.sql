-- 0033 ADMIN CONSOLE (founder: "for the dev board add email and account access so I can grant people credits,
-- see live stats and give full maximum info"). Everything here is ADMIN ONLY: each function checks
-- profiles.is_admin for the caller and says "Admins only." otherwise. Nothing here lets an admin act AS a user
-- (no impersonation): they can READ an account and ADD or REMOVE extra Crawlers, and every change is logged.

create table if not exists public.admin_grants (
  id bigserial primary key,
  admin_id uuid references auth.users(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  crawlers integer not null,          -- the change that was actually applied (can be negative)
  balance_after integer not null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.admin_grants enable row level security;
revoke all on public.admin_grants from public, anon, authenticated;

create or replace function public.admin_only() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce((select is_admin from public.profiles where id = auth.uid()), false) then
    raise exception 'Admins only.';
  end if;
end $$;
revoke all on function public.admin_only() from public, anon;
grant execute on function public.admin_only() to authenticated;

-- People list with the numbers that matter, searchable by email or id.
create or replace function public.admin_users(p_search text default '', p_limit integer default 50, p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_q text := replace(replace(coalesce(trim(p_search), ''), '%', ''), '_', '');
        v_total integer; v_rows jsonb;
begin
  perform public.admin_only();
  select count(*) into v_total from public.profiles p join auth.users u on u.id = p.id
   where v_q = '' or u.email ilike '%' || v_q || '%' or p.id::text = v_q;
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_rows from (
    select p.id, u.email, u.created_at, u.last_sign_in_at, (u.email_confirmed_at is not null) as verified,
           p.is_admin, public.active_plan(p.id) as plan, p.pack_crawlers, p.bonus_tests,
           (select count(*) from public.tests t where t.user_id = p.id) as tests,
           (select max(t.created_at) from public.tests t where t.user_id = p.id) as last_test_at,
           (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.user_id = p.id) as paid_cents
      from public.profiles p join auth.users u on u.id = p.id
     where v_q = '' or u.email ilike '%' || v_q || '%' or p.id::text = v_q
     order by u.created_at desc
     limit greatest(1, least(coalesce(p_limit, 50), 100)) offset greatest(0, coalesce(p_offset, 0))
  ) r;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end $$;
revoke all on function public.admin_users(text, integer, integer) from public, anon;
grant execute on function public.admin_users(text, integer, integer) to authenticated;

-- One account, everything we know (read only).
create or replace function public.admin_user_detail(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  perform public.admin_only();
  select jsonb_build_object(
    'user', (select jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
                'verified', u.email_confirmed_at is not null, 'providers', coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb),
                'onboarded', coalesce((u.raw_user_meta_data ->> 'onboarded')::boolean, false))
             from auth.users u where u.id = p_user),
    'profile', (select to_jsonb(p) - 'stripe_customer_id' from public.profiles p where p.id = p_user),
    'stripe_customer', (select p.stripe_customer_id from public.profiles p where p.id = p_user),
    'plan', public.active_plan(p_user),
    'has_paid', public.has_paid(p_user),
    'subscription', (select to_jsonb(s) from public.subscriptions s where s.user_id = p_user order by s.updated_at desc limit 1),
    'tests', coalesce((select jsonb_agg(t) from (
        select id, url, goal, status, stage, score, total, tier, pack_used, cost_usd, error, created_at
          from public.tests where user_id = p_user order by created_at desc limit 25) t), '[]'::jsonb),
    'tests_total', (select count(*) from public.tests where user_id = p_user),
    'ai_cost_total', (select coalesce(sum(cost_usd), 0) from public.tests where user_id = p_user),
    'purchases', coalesce((select jsonb_agg(x) from (
        select id, plan_id, crawlers, amount_cents, created_at from public.purchases where user_id = p_user order by created_at desc limit 20) x), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(x) from (
        select id, plan_id, amount_cents, paid_at from public.payments where user_id = p_user order by paid_at desc limit 20) x), '[]'::jsonb),
    'answers', (select to_jsonb(a) - 'user_id' from public.signup_answers a where a.user_id = p_user),
    'launch_grant', (select to_jsonb(g) - 'user_id' from public.launch_grants g where g.user_id = p_user limit 1),
    'grants', coalesce((select jsonb_agg(x) from (
        select g.id, g.crawlers, g.balance_after, g.note, g.created_at, au.email as admin_email
          from public.admin_grants g left join auth.users au on au.id = g.admin_id
         where g.user_id = p_user order by g.created_at desc limit 20) x), '[]'::jsonb),
    'crawls_total', (select count(*) from public.crawls where user_id = p_user),
    'saved_minds', (select count(*) from public.saved_audiences where user_id = p_user)
  ) into v;
  if v -> 'user' is null or v -> 'user' = 'null'::jsonb then raise exception 'No such account.'; end if;
  return v;
end $$;
revoke all on function public.admin_user_detail(uuid) from public, anon;
grant execute on function public.admin_user_detail(uuid) to authenticated;

-- Give (or take back) extra Crawlers. They never expire, count as paid Crawlers (full report), but NOT Ad Analysis.
create or replace function public.admin_grant_crawlers(p_user uuid, p_amount integer, p_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_before integer; v_after integer;
begin
  perform public.admin_only();
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100000 then raise exception 'Pick an amount between 1 and 100,000 (negative takes some back).'; end if;
  if length(coalesce(p_note, '')) > 200 then raise exception 'Note is too long (200 characters max).'; end if;
  select pack_crawlers into v_before from public.profiles where id = p_user for update;
  if not found then raise exception 'No such account.'; end if;
  v_after := greatest(0, v_before + p_amount);
  update public.profiles set pack_crawlers = v_after where id = p_user;
  insert into public.admin_grants (admin_id, user_id, crawlers, balance_after, note)
    values (auth.uid(), p_user, v_after - v_before, v_after, nullif(trim(p_note), ''));
  return jsonb_build_object('before', v_before, 'after', v_after, 'changed', v_after - v_before);
end $$;
revoke all on function public.admin_grant_crawlers(uuid, integer, text) from public, anon;
grant execute on function public.admin_grant_crawlers(uuid, integer, text) to authenticated;

-- LIVE STATS: everything on one screen. Times use the same zone as the daily Slack report.
create or replace function public.admin_live_stats()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_tz text := public.ops_tz();
  v_today timestamptz := date_trunc('day', now() at time zone v_tz) at time zone v_tz;
  v jsonb;
begin
  perform public.admin_only();
  select jsonb_build_object(
    'now', now(), 'tz', v_tz,
    'worker', (select value from public.ops_state where key = 'worker'),
    'queue', jsonb_build_object(
      'queued', (select count(*) from public.jobs where status = 'queued'),
      'running', (select count(*) from public.jobs where status = 'running'),
      'oldest_wait_sec', (select coalesce(extract(epoch from now() - min(created_at))::int, 0) from public.jobs where status = 'queued'),
      'failed_24h', (select count(*) from public.jobs where status = 'failed' and updated_at > now() - interval '24 hours')),
    'users', jsonb_build_object(
      'total', (select count(*) from public.profiles),
      'today', (select count(*) from auth.users where created_at >= v_today),
      'd7', (select count(*) from auth.users where created_at > now() - interval '7 days'),
      'verified', (select count(*) from auth.users where email_confirmed_at is not null),
      'signed_in_24h', (select count(*) from auth.users where last_sign_in_at > now() - interval '24 hours'),
      'waitlist', (select count(*) from public.waitlist where unsubscribed_at is null)),
    'money', jsonb_build_object(
      'today', (select coalesce(sum(amount_cents), 0) from public.payments where paid_at >= v_today),
      'week', (select coalesce(sum(amount_cents), 0) from public.payments where paid_at > now() - interval '7 days'),
      'month', (select coalesce(sum(amount_cents), 0) from public.payments where paid_at > now() - interval '30 days'),
      'all', (select coalesce(sum(amount_cents), 0) from public.payments),
      'mrr', (select coalesce(sum(public.plan_price_cents(plan_id)), 0) from public.subscriptions
               where status = 'active' and period_end > now() - interval '3 days'),
      'subs', (select coalesce(jsonb_object_agg(plan_id, n), '{}'::jsonb) from (
                 select plan_id, count(*) n from public.subscriptions
                  where status = 'active' and period_end > now() - interval '3 days' group by plan_id) s),
      'failing', (select count(*) from public.subscriptions where status = 'past_due'),
      'cancelling', (select count(*) from public.subscriptions where status = 'active' and cancel_at_period_end)),
    'tests', jsonb_build_object(
      'live', (select count(*) from public.tests where status in ('queued', 'running')),
      'today', (select count(*) from public.tests where created_at >= v_today),
      'h24', (select count(*) from public.tests where created_at > now() - interval '24 hours'),
      'done_today', (select count(*) from public.tests where status = 'done' and created_at >= v_today),
      'failed_24h', (select count(*) from public.tests where status = 'failed' and created_at > now() - interval '24 hours'),
      'customers_today', (select coalesce(sum(total), 0) from public.tests where status = 'done' and created_at >= v_today),
      'customers_all', (select coalesce(sum(total), 0) from public.tests where status = 'done'),
      'ai_cost_today', (select coalesce(sum(cost_usd), 0) from public.tests where created_at >= v_today),
      'ai_cost_week', (select coalesce(sum(cost_usd), 0) from public.tests where created_at > now() - interval '7 days'),
      'ai_cost_all', (select coalesce(sum(cost_usd), 0) from public.tests)),
    'series', jsonb_build_object(
      'tests_hourly', coalesce((select jsonb_agg(jsonb_build_object('t', h, 'n', n) order by h) from (
          select g as h, (select count(*) from public.tests t where t.created_at >= g and t.created_at < g + interval '1 hour') n
            from generate_series(date_trunc('hour', now()) - interval '23 hours', date_trunc('hour', now()), interval '1 hour') g) x), '[]'::jsonb),
      'signups_daily', coalesce((select jsonb_agg(jsonb_build_object('t', d, 'n', n) order by d) from (
          select d, (select count(*) from auth.users u where u.created_at >= d and u.created_at < d + interval '1 day') n
            from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d) x), '[]'::jsonb),
      'revenue_daily', coalesce((select jsonb_agg(jsonb_build_object('t', d, 'n', n) order by d) from (
          select d, (select coalesce(sum(amount_cents), 0) from public.payments p where p.paid_at >= d and p.paid_at < d + interval '1 day') n
            from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d) x), '[]'::jsonb)),
    'running_now', coalesce((select jsonb_agg(r) from (
        select t.id, t.url, t.status, t.stage, t.progress, t.created_at, u.email
          from public.tests t left join auth.users u on u.id = t.user_id
         where t.status in ('queued', 'running') order by t.created_at limit 12) r), '[]'::jsonb),
    'recent_signups', coalesce((select jsonb_agg(r) from (
        select u.id, u.email, u.created_at, (u.email_confirmed_at is not null) as verified, a.heard_from
          from auth.users u left join public.signup_answers a on a.user_id = u.id order by u.created_at desc limit 10) r), '[]'::jsonb),
    'recent_failures', coalesce((select jsonb_agg(r) from (
        select t.id, t.url, t.error, t.created_at, u.email from public.tests t left join auth.users u on u.id = t.user_id
         where t.status = 'failed' order by t.created_at desc limit 6) r), '[]'::jsonb),
    'recent_events', coalesce((select jsonb_agg(r) from (
        select kind, data, created_at from public.ops_events order by id desc limit 15) r), '[]'::jsonb),
    'grants_recent', coalesce((select jsonb_agg(r) from (
        select g.crawlers, g.note, g.created_at, u.email from public.admin_grants g left join auth.users u on u.id = g.user_id order by g.id desc limit 6) r), '[]'::jsonb)
  ) into v;
  return v;
end $$;
revoke all on function public.admin_live_stats() from public, anon;
grant execute on function public.admin_live_stats() to authenticated;

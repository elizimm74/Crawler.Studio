-- 0031: NO GAPS AFTER CANCELLING + CANCEL REASONS (2026-11-29, founder: "easy cancellation, ask why,
-- no gaps so people don't keep access after cancelling, and one paid analysis doesn't unlock more").
--  1. live_sub / active_plan also check the paid-until date (period_end + 3 days for renewals in
--     flight). Before, access ended ONLY when Stripe's "subscription deleted" webhook arrived; a lost
--     webhook meant a free plan forever.
--  2. The retired sandbox plans (launch / studio) no longer grant Ad Analysis from the SAVED
--     profiles.plan (which could be stale). Ads now come ONLY from a live paid plan.
--  3. test_size_for reads the live plan, not the saved one.
--  4. cancel_reasons: why people cancel (save_cancel_reason, admin_cancel_reasons).

create or replace function public.live_sub(p_user uuid)
returns public.subscriptions language sql stable security definer set search_path = '' as $$
  select s.* from public.subscriptions s
   where s.user_id = p_user and s.status in ('active', 'trialing') and public.plan_customers(s.plan_id) > 0
     and (s.period_end is null or s.period_end > now() - interval '3 days')
   order by public.plan_customers(s.plan_id) desc limit 1
$$;

create or replace function public.active_plan(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select s.plan_id from public.subscriptions s
      where s.user_id = p_user and s.status in ('active', 'trialing', 'past_due')
        and (s.period_end is null or s.period_end > now() - interval '3 days')
      order by public.plan_customers(s.plan_id) desc, (s.plan_id = 'studio') desc limit 1),
    'free')
$$;

create or replace function public.can_analyze_video(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = p_user), false)
      or coalesce(public.plan_has_ads((public.live_sub(p_user)).plan_id), false)
$$;

create or replace function public.test_size_for(p_user uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select case when coalesce(p.is_admin, false) or (public.live_sub(p_user)).id is not null or p.bonus_tests > 0
                or public.verified_referrals(p_user) >= public.referrals_needed()
              then public.full_customers() else public.starter_customers() end
    from public.profiles p where p.id = p_user
$$;

-- start_test: identical to 0029 except the free path no longer lets a saved 'launch'/'studio' plan run video
create or replace function public.start_test(p_crawl_id text, p_settings jsonb, p_secret text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_crawl public.crawls;
  v_profile public.profiles;
  v_sub public.subscriptions;
  v_used integer;
  v_id text;
  v_count integer;
  v_allowed integer;
  v_asked integer;
  v_left integer := 0;
  v_pack integer := 0;
  v_tier text;
  v_video boolean := coalesce(p_settings ->> 'kind', '') = 'video';
begin
  if v_user is null then raise exception 'Please sign in first.'; end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or pg_column_size(p_settings) > 65536 then
    raise exception 'Those test settings are too large.';
  end if;
  if p_secret is not null and length(p_secret) > 4096 then raise exception 'Bad login details.'; end if;
  select * into v_crawl from public.crawls where id = p_crawl_id and user_id = v_user;
  if not found then raise exception 'That analysis was not found. Analyze the URL again.'; end if;
  if v_crawl.status <> 'done' then raise exception 'The analysis is not finished yet.'; end if;
  v_video := v_video or coalesce(v_crawl.data ->> 'kind', '') = 'video';

  select * into v_profile from public.profiles where id = v_user for update;
  if not found then
    insert into public.profiles (id) values (v_user) returning * into v_profile;
  end if;

  v_asked := case when (p_settings ->> 'count') in ('25', '100', '250', '500', '1000') then (p_settings ->> 'count')::integer else 100 end;
  v_sub := public.live_sub(v_user);

  if v_profile.is_admin then
    v_count := v_asked;
  elsif v_sub.id is not null or v_profile.pack_crawlers > 0 then
    perform public.check_job_cap(v_user);
    if v_sub.id is not null then
      if v_video and not public.plan_has_ads(v_sub.plan_id) then raise exception 'PLAN_NO_ADS'; end if;
      v_left := greatest(0, public.plan_customers(v_sub.plan_id) - public.customers_used(v_user, public.allowance_start(v_sub)));
    elsif v_video then
      raise exception 'PLAN_NO_ADS';
    end if;
    if v_video then
      if v_asked > v_left then raise exception 'LIMIT_REACHED'; end if;
    else
      if v_asked > v_left + v_profile.pack_crawlers then raise exception 'LIMIT_REACHED'; end if;
      v_pack := greatest(0, v_asked - v_left);
    end if;
    v_count := v_asked;
    if v_pack > 0 then
      update public.profiles set pack_crawlers = pack_crawlers - v_pack where id = v_user;
    end if;
  else
    perform public.check_job_cap(v_user);
    if v_video then raise exception 'PLAN_NO_ADS'; end if; -- ads only with a live paid plan
    select count(*) into v_used from public.tests where user_id = v_user and status <> 'error';
    v_allowed := public.plan_test_limit(v_profile.plan) + v_profile.bonus_tests
                 + case when public.verified_referrals(v_user) >= public.referrals_needed() then 1 else 0 end;
    if v_used >= v_allowed then raise exception 'LIMIT_REACHED'; end if;
    v_count := public.test_size_for(v_user);
    if v_used = 0 and v_profile.plan = 'free' and v_profile.bonus_tests <= 0 then v_tier := 'trial'; end if;
  end if;

  v_id := public.short_id();
  insert into public.tests (id, user_id, crawl_id, url, goal, status, total, pack_used, tier, data)
  values (v_id, v_user, p_crawl_id, v_crawl.url, left(p_settings #>> '{profile,goal}', 200), 'queued', v_count, v_pack, v_tier,
          jsonb_build_object('settings', p_settings || jsonb_build_object('count', v_count)));
  insert into public.jobs (kind, ref_id, user_id, secret, max_attempts) values ('run', v_id, v_user, p_secret, 2);
  return v_id;
end $$;

-- my_plan: identical to before except "ads" comes only from a live paid plan (or admin)
create or replace function public.my_plan()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
  v_refs integer;
  v_used integer;
  v_limit integer;
  v_bought boolean;
  v_sub public.subscriptions;
  v_live public.subscriptions;
  v_cust_used integer;
  v_start timestamptz;
begin
  if v_user is null then raise exception 'Please sign in first.'; end if;
  select * into v_profile from public.profiles where id = v_user;
  v_refs := public.verified_referrals(v_user);
  v_bought := exists (select 1 from public.purchases where user_id = v_user);
  select count(*) into v_used from public.tests where user_id = v_user and status <> 'error';
  v_limit := public.plan_test_limit(v_profile.plan) + v_profile.bonus_tests
             + case when v_refs >= public.referrals_needed() then 1 else 0 end;
  select * into v_sub from public.subscriptions
   where user_id = v_user order by (status in ('active', 'trialing', 'past_due')) desc, event_at desc limit 1;
  v_live := public.live_sub(v_user);
  if v_live.id is not null then
    v_start := public.allowance_start(v_live);
    v_cust_used := public.customers_used(v_user, v_start);
  end if;
  return jsonb_build_object(
    'plan', case when v_live.id is null and v_bought then 'pack' when v_live.id is null then 'free' else v_live.plan_id end,
    'unlimited', coalesce(v_profile.is_admin, false),
    'customers', case when v_live.id is not null or v_profile.pack_crawlers > 0 then 100 else public.test_size_for(v_user) end,
    'used', v_used,
    'limit', v_limit,
    'left', greatest(0, v_limit - v_used),
    'packs', v_profile.pack_crawlers,
    'paid', public.has_paid(v_user),
    'priority', public.user_priority(v_user),
    'ads', coalesce(v_profile.is_admin, false) or (v_live.id is not null and public.plan_has_ads(v_live.plan_id)),
    'monthly', case when v_live.id is null then null else jsonb_build_object(
        'allowance', public.plan_customers(v_live.plan_id), 'used', v_cust_used,
        'left', greatest(0, public.plan_customers(v_live.plan_id) - v_cust_used),
        'resets', case when v_live.billing_interval = 'year' then v_start + interval '1 month' else v_live.period_end end) end,
    'billing', v_profile.stripe_customer_id is not null,
    'subscription', case when v_sub.id is null then null else jsonb_build_object(
        'plan', v_sub.plan_id, 'status', v_sub.status, 'renews', v_sub.period_end,
        'cancelling', v_sub.cancel_at_period_end, 'interval', v_sub.billing_interval) end,
    'referrals', jsonb_build_object('count', v_refs, 'needed', public.referrals_needed(), 'code', v_profile.referral_code));
end $$;

-- ---------- why people cancel ----------
create table if not exists public.cancel_reasons (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  subscription_id text,
  plan_id text,
  reason text not null check (reason in ('too_expensive', 'not_using', 'not_accurate', 'missing_feature', 'switching', 'one_launch', 'other')),
  detail text check (length(detail) <= 500),
  created_at timestamptz not null default now()
);
alter table public.cancel_reasons enable row level security; -- no policies: only the functions below touch it
revoke all on public.cancel_reasons from anon, authenticated;

create or replace function public.save_cancel_reason(p_sub text, p_reason text, p_detail text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_plan text;
begin
  if v_user is null then raise exception 'Please sign in first.'; end if;
  select plan_id into v_plan from public.subscriptions where id = p_sub and user_id = v_user;
  if not found then raise exception 'That plan was not found.'; end if;
  if p_reason not in ('too_expensive', 'not_using', 'not_accurate', 'missing_feature', 'switching', 'one_launch', 'other') then
    raise exception 'Unknown reason.';
  end if;
  if (select count(*) from public.cancel_reasons where user_id = v_user and created_at > now() - interval '1 day') >= 5 then
    return; -- flood guard
  end if;
  insert into public.cancel_reasons (user_id, subscription_id, plan_id, reason, detail)
  values (v_user, p_sub, v_plan, p_reason, nullif(left(btrim(regexp_replace(coalesce(p_detail, ''), '[[:cntrl:]]', ' ', 'g')), 500), ''));
end $$;
revoke all on function public.save_cancel_reason(text, text, text) from public, anon;
grant execute on function public.save_cancel_reason(text, text, text) to authenticated;

create or replace function public.admin_cancel_reasons(p_days integer default 90)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce((select is_admin from public.profiles where id = auth.uid()), false) then raise exception 'Admins only.'; end if;
  return jsonb_build_object(
    'counts', coalesce((select jsonb_object_agg(reason, n) from (
        select reason, count(*) n from public.cancel_reasons where created_at > now() - make_interval(days => greatest(1, least(p_days, 3650))) group by reason) x), '{}'::jsonb),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('reason', reason, 'plan', plan_id, 'detail', detail, 'at', created_at) order by created_at desc) from (
        select * from public.cancel_reasons where created_at > now() - make_interval(days => greatest(1, least(p_days, 3650))) order by created_at desc limit 50) y), '[]'::jsonb));
end $$;
revoke all on function public.admin_cancel_reasons(integer) from public, anon;
grant execute on function public.admin_cancel_reasons(integer) to authenticated;

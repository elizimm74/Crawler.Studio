-- 0036: the free test is gone; a $1 trial takes its place (2026-12-03, founder).
--  * Free accounts get NO free test (plan_test_limit('free') = 0) and the friend-invite bonus
--    test is removed from the rules (verified_referrals no longer adds a test).
--  * A new one-time pack, 'trial1': $1 for 25 Crawlers. Buyable ONCE per account (the checkout
--    route refuses a second one; record_pack also refuses to credit it twice).
--  * The trial is a normal paid pack, so its report is the FULL report (no preview lock).

-- 1) free plan: no test without a purchase
create or replace function public.plan_test_limit(p_plan text)
returns integer
language sql
immutable
set search_path to ''
as $function$ select 0 $function$;

-- 2) analyses: free accounts may analyze only with paid Crawlers or a live plan (no referral bonus)
create or replace function public.can_analyze(p_user uuid)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  v_profile public.profiles;
  v_used integer;
begin
  select * into v_profile from public.profiles where id = p_user;
  if not found then return true; end if;
  if v_profile.is_admin then return true; end if;
  if (public.live_sub(p_user)).id is not null then return true; end if;
  if v_profile.pack_crawlers > 0 then return true; end if;
  select count(*) into v_used from public.tests where user_id = p_user and status <> 'error';
  return v_used < public.plan_test_limit(v_profile.plan) + v_profile.bonus_tests;
end $function$;

-- 3) test size: the invite-unlock is gone (full size comes from a plan, a pack, or admin)
create or replace function public.test_size_for(p_user uuid)
returns integer
language sql
stable security definer
set search_path to ''
as $function$
  select case when coalesce(p.is_admin, false) or (public.live_sub(p_user)).id is not null or p.bonus_tests > 0
              then public.full_customers() else public.starter_customers() end
    from public.profiles p where p.id = p_user
$function$;

-- 4) the $1 trial pack: 25 Crawlers for $1
create or replace function public.pack_crawlers(p_pack text)
returns integer
language sql
immutable
set search_path to ''
as $function$
  select case p_pack
    when 'trial1' then 25
    when 'test100' then 100 when 'test250' then 250 when 'test500' then 500 when 'test1000' then 1000
    when 'pack500' then 500 when 'pack2000' then 2000 when 'pack10000' then 10000 when 'pack25000' then 25000
    else 0 end
$function$;

create or replace function public.pack_price_cents(p_pack text)
returns integer
language sql
immutable
set search_path to ''
as $function$
  select case p_pack
    when 'trial1' then 100
    when 'test100' then 900 when 'test250' then 1900 when 'test500' then 2900 when 'test1000' then 4900
    when 'pack500' then 900 when 'pack2000' then 2900 when 'pack10000' then 9900 when 'pack25000' then 19900
    else 0 end
$function$;

-- 5) allow the new id in purchases / payments history
alter table public.purchases drop constraint if exists purchases_plan_id_check;
alter table public.purchases add constraint purchases_plan_id_check check (plan_id = any (array[
  'launch'::text, 'studio'::text, 'pack500'::text, 'pack2000'::text, 'pack10000'::text, 'pack25000'::text,
  'test100'::text, 'test250'::text, 'test500'::text, 'test1000'::text, 'trial1'::text]));

-- 6) the trial is bought ONCE: a second credit is refused here too (the checkout route checks first)
create or replace function public.record_pack(p_session text, p_user uuid, p_pack text, p_amount integer, p_currency text default 'usd', p_customer text default null)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_crawlers integer := public.pack_crawlers(p_pack);
begin
  if p_session is null or p_session !~ '^cs_[A-Za-z0-9_]{8,200}$' then raise exception 'Bad session id.'; end if;
  if v_crawlers <= 0 then raise exception 'Unknown pack.'; end if;
  if p_amount is null or p_amount < 0 or p_amount > public.pack_price_cents(p_pack) then raise exception 'Bad amount.'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Unknown user.'; end if;
  if p_pack = 'trial1' and exists (select 1 from public.purchases where user_id = p_user and plan_id = 'trial1') then
    return false; -- the $1 trial is once per account
  end if;
  insert into public.purchases (id, user_id, plan_id, tests, crawlers, amount_cents, currency)
  values (p_session, p_user, p_pack, 0, v_crawlers, p_amount, coalesce(p_currency, 'usd'))
  on conflict (id) do nothing;
  if not found then return false; end if; -- already counted (Stripe retries)
  update public.profiles
     set pack_crawlers = pack_crawlers + v_crawlers,
         stripe_customer_id = coalesce(stripe_customer_id, case when p_customer ~ '^cus_[A-Za-z0-9_]{6,200}$' then p_customer end)
   where id = p_user;
  insert into public.payments (id, user_id, plan_id, amount_cents, currency, paid_at)
  values (p_session, p_user, p_pack, p_amount, coalesce(p_currency, 'usd'), now())
  on conflict (id) do nothing;
  return true;
end $function$;

-- 7) start_test: same rules as before, minus the invite-unlock in the free-branch limit.
create or replace function public.start_test(p_crawl_id text, p_settings jsonb, p_secret text default null)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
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

  v_asked := case when (p_settings ->> 'count') in ('25', '100', '250', '500', '1000', '2500', '5000', '10000', '30000')
                  then (p_settings ->> 'count')::integer else 100 end;
  v_sub := public.live_sub(v_user);
  if v_asked > 1000 then
    if v_video or v_crawl.url like 'app://%' then raise exception 'BIG_TEST_KIND'; end if;
    if not coalesce(v_profile.is_admin, false)
       and (v_sub.id is null or coalesce(public.plan_priority(v_sub.plan_id), 0) < 1) then
      raise exception 'BIG_TEST_PLAN';
    end if;
  end if;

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
    -- no plan and no Crawlers bought: no free test any more (2026-12-03, the $1 trial replaces it)
    raise exception 'LIMIT_REACHED';
  end if;

  v_id := public.short_id();
  insert into public.tests (id, user_id, crawl_id, url, goal, status, total, pack_used, tier, data)
  values (v_id, v_user, p_crawl_id, v_crawl.url, left(p_settings #>> '{profile,goal}', 200), 'queued', v_count, v_pack, v_tier,
          jsonb_build_object('settings', p_settings || jsonb_build_object('count', v_count)));
  insert into public.jobs (kind, ref_id, user_id, secret, max_attempts) values ('run', v_id, v_user, p_secret, 2);
  return v_id;
end $function$;

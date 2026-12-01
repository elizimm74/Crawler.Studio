-- 0035: BIG TESTS (2026-12-01, the "10x faster" engine).
-- start_test is the same as in 0031, plus test sizes 2,500 / 5,000 / 10,000 / 30,000, which are allowed
-- only for website and idea tests, and only on a priority plan (Pro, Agency) or for admins.
-- The monthly allowance check below still applies, so Pro (15,000 a month) can't start a 30,000 test.
-- Keep the size list in sync with TEST_SIZES + BIG_TEST_SIZES in src/lib/plans.ts.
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

  v_asked := case when (p_settings ->> 'count') in ('25', '100', '250', '500', '1000', '2500', '5000', '10000', '30000')
                  then (p_settings ->> 'count')::integer else 100 end;
  v_sub := public.live_sub(v_user);
  -- BIG TESTS (over 1,000): website and idea tests only, on a priority plan (Pro / Agency) or as an admin.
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

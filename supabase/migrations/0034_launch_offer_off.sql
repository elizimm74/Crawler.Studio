-- 0034 (applied via the dashboard tool as "launch_offer_off"): the launch-week offer is switched off (0 spots).
create or replace function public.launch_offer_config() returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('start', '2026-12-05T05:00:00Z', 'end', '2026-12-13T05:00:00Z', 'spots', 0, 'crawlers', 1000)
$$;

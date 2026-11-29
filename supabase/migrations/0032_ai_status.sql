-- 0032: IS TESTING WORKING RIGHT NOW? (2026-11-29, founder: "make sure analyses are actually working").
-- The worker writes its own status into ops_state key 'worker' (src/worker/health.ts): whether
-- Anthropic accepts its AI key, when it last checked, when it was last seen. ai_status() turns that into
--   'ok'       the worker is running and the key works
--   'paused'   the key is rejected / missing (tests would fail): the website pauses new tests
--   'offline'  the worker hasn't been seen for 15 minutes (tests would wait in the queue)
--   'unknown'  no status yet (an older worker that doesn't report)
-- Signed-in users get only the state. Admins also get the details (never the key itself).
create or replace function public.ai_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb := (select value from public.ops_state where key = 'worker');
  v_state text;
  v_seen timestamptz;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if v is null then
    v_state := 'unknown';
  else
    v_seen := nullif(v ->> 'seenAt', '')::timestamptz;
    if v_seen is null or v_seen < now() - interval '15 minutes' then v_state := 'offline';
    elsif v ->> 'ai' in ('rejected', 'missing') then v_state := 'paused';
    else v_state := 'ok';
    end if;
  end if;
  if coalesce((select is_admin from public.profiles where id = auth.uid()), false) then
    return jsonb_build_object('state', v_state, 'details', v);
  end if;
  return jsonb_build_object('state', v_state);
end $$;
revoke all on function public.ai_status() from public, anon;
grant execute on function public.ai_status() to authenticated;

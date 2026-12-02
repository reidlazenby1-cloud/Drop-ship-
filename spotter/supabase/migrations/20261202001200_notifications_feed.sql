-- =============================================================================
-- Spotter: notification feed with safe actor details
-- Who liked you stays hidden for regular likes (that's a premium perk); matches,
-- messages and superlikes show the person.
-- =============================================================================

create or replace function public.get_notifications(p_limit integer default 60)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select coalesce(jsonb_agg(item order by sort_at desc), '[]'::jsonb) into v_result
  from (
    select
      jsonb_build_object(
        'id', n.id,
        'type', n.type,
        'count', n.count,
        'match_id', n.match_id,
        'data', n.data,
        'created_at', n.created_at,
        'updated_at', n.updated_at,
        'read', n.read_at is not null,
        'actor', case
          when n.type in ('match', 'message', 'superlike') and n.actor_id is not null and public.can_view_profile(n.actor_id)
            then private.mini_card(n.actor_id)
          else null
        end
      ) as item,
      n.updated_at as sort_at
    from public.notifications n
    where n.user_id = v_uid
      and (n.actor_id is null or not public.is_blocked_pair(v_uid, n.actor_id))
    order by n.updated_at desc
    limit least(greatest(coalesce(p_limit, 60), 1), 200)
  ) feed;
  return v_result;
end;
$$;

grant execute on function public.get_notifications(integer) to authenticated;

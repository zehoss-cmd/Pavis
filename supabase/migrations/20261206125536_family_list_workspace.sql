-- Read-only family list. The only audit projection is the active caller's own edits
-- to currently readable families during the last 30 days; never expose audit rows.
create function private.family_my_edits(p_org uuid)
returns table(family_id uuid, my_edited_at timestamptz)
language sql stable strict security definer set search_path='' as $$
 select a.target_id,max(a.occurred_at)
 from public.audit_logs a
 join public.patent_families f on f.organization_id=a.organization_id and f.id=a.target_id
 where a.organization_id=p_org and a.actor_user_id=(select auth.uid())
   and a.action='patent.family.updated' and a.occurred_at>=now()-interval '30 days'
   and exists(
    select 1 from public.organization_members m
    where m.organization_id=p_org and m.user_id=(select auth.uid()) and m.status='active'
   )
 group by a.target_id
$$;
revoke all on function private.family_my_edits(uuid) from public,anon,authenticated;
grant execute on function private.family_my_edits(uuid) to authenticated;

create function public.family_workspace_list(
 p_org uuid, p_query text, p_sort text, p_page integer, p_size integer, p_mine boolean,
 p_anchor uuid default null
) returns jsonb
language sql stable security invoker set search_path='' as $$
with input as (
 select '%' || replace(replace(replace(left(coalesce(btrim(p_query),''),100),chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_') || '%' as pattern,
  greatest(1,least(coalesce(p_page,1),1000)) as requested,
  case when p_size in (10,25,50) then p_size else 25 end as size,
  case
   when p_sort='my_updated' and p_mine is true then p_sort
   when p_sort in ('name_desc','updated','linked','jurisdictions') then p_sort
   else 'name'
  end as sort
), matching as materialized (
 select f.id,f.name,f.updated_at,e.my_edited_at
 from input i cross join public.patent_families f
 left join private.family_my_edits(case when p_mine is true then p_org end) e on e.family_id=f.id
 where f.organization_id=p_org and f.name ilike i.pattern escape chr(92)
  and (p_mine is not true or e.my_edited_at is not null)
), counted as materialized (
 select m.*,a.linked_count,a.jurisdiction_count from matching m
 cross join lateral (
  select count(*) as linked_count,count(distinct p.jurisdiction) as jurisdiction_count
  from public.patent_assets p where p.organization_id=p_org and p.family_id=m.id
 ) a
), ranked as materialized (
 select c.*,row_number() over (order by
  case when i.sort='linked' then linked_count end desc nulls last,
  case when i.sort='jurisdictions' then jurisdiction_count end desc nulls last,
  case when i.sort='updated' then updated_at end desc nulls last,
  case when i.sort='my_updated' then my_edited_at end desc nulls last,
  case when i.sort='name_desc' then name end desc nulls last,
  case when i.sort<>'name_desc' then name end asc nulls last,
  id asc) as row_num
 from counted c cross join input i
), meta as (
 select count(*) as total,max(row_num) filter (where id=p_anchor) as anchor_position from ranked
), choice as (
 select m.total,i.size,
   coalesce(m.anchor_position between 1 and 1000*i.size,false) as anchor_found,
   case when m.anchor_position between 1 and 1000*i.size then (m.anchor_position-1)/i.size+1
    else least(i.requested,greatest(1,(m.total+i.size-1)/i.size)) end as display_page
 from meta m cross join input i
)
select jsonb_build_object('count',c.total,'page',c.display_page,'anchor_found',c.anchor_found,
 'rows',coalesce((select jsonb_agg(to_jsonb(r)-'row_num' order by r.row_num) from ranked r
   where r.row_num>(c.display_page-1)*c.size and r.row_num<=c.display_page*c.size),'[]'::jsonb))
from choice c
$$;
revoke all on function public.family_workspace_list(uuid,text,text,integer,integer,boolean,uuid) from public,anon,authenticated;
grant execute on function public.family_workspace_list(uuid,text,text,integer,integer,boolean,uuid) to authenticated;

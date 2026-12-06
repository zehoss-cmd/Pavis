-- Read-only, organization-scoped filtered and ranked list. Preserve the opened row's page.
create function public.portfolio_workspace_list(
  p_org uuid, p_query text, p_field text, p_sort text, p_page integer, p_size integer, p_anchor uuid default null
) returns jsonb
language sql stable security invoker set search_path='' as $$
with input as (
 select '%' || replace(replace(replace(left(coalesce(btrim(p_query),''),100),chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_') || '%' as pattern,
   greatest(1,least(coalesce(p_page,1),1000)) as requested,
   case when p_size in (10,25,50) then p_size else 25 end as size
), matching as materialized (
 select p.id,p.name,p.description,p.created_at,p.updated_at,
   (select count(*) from public.patent_portfolio_assets l where l.organization_id=p_org and l.portfolio_id=p.id) as linked_count
 from public.patent_portfolios p cross join input i
 where p.organization_id=p_org and (
   coalesce(btrim(p_query),'')='' or
   (p_field in ('name','all') and p.name ilike i.pattern escape chr(92)) or
   (p_field in ('description','all') and p.description ilike i.pattern escape chr(92))
 )
), ranked as materialized (
 select m.*,row_number() over (order by
  case when p_sort='linked' then linked_count end desc nulls last,
  case when p_sort='modified' then updated_at end desc nulls last,
  case when p_sort='name' then name end asc nulls last,
  case when p_sort='oldest' then created_at end asc nulls last,
  case when p_sort is null or p_sort not in ('name','oldest') then created_at end desc nulls last,
  case when p_sort in ('name','oldest') then id end asc nulls last,
  id desc) as row_num
 from matching m
), meta as (
 select count(*) as total,max(row_num) filter (where id=p_anchor) as anchor_position from ranked
), choice as (
 select m.total,m.anchor_position,i.size,
   case when m.anchor_position is not null and m.anchor_position<=1000*i.size then
     (m.anchor_position-1)/i.size+1
   else i.requested end as display_page
 from meta m cross join input i
)
select jsonb_build_object('count',c.total,'page',c.display_page,
 'anchor_found',c.anchor_position is not null,'rows',
 coalesce((select jsonb_agg(to_jsonb(r)-'row_num' order by r.row_num) from ranked r
   where r.row_num>(c.display_page-1)*c.size and r.row_num<=c.display_page*c.size),'[]'::jsonb))
from choice c;
$$;
revoke all on function public.portfolio_workspace_list(uuid,text,text,text,integer,integer,uuid) from public,anon,authenticated;
grant execute on function public.portfolio_workspace_list(uuid,text,text,text,integer,integer,uuid) to authenticated;

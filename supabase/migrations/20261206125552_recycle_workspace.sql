-- Narrow read-only views for the existing organization-scoped registry recycle bin.
-- No snapshot, financial values, free-text notes or deleted_by identity are returned.
create function private.registry_recycle_check_access(p_org uuid) returns void
language plpgsql stable security definer set search_path='' as $$
begin
 if p_org is null or auth.uid() is null or not exists (
  select 1 from public.organization_members m where m.organization_id=p_org and m.user_id=auth.uid()
   and m.status='active' and m.role in ('admin','ip_manager')
 ) then raise exception 'not authorized' using errcode='42501'; end if;
end;
$$;
revoke all on function private.registry_recycle_check_access(uuid) from public,anon,authenticated;

create function private.registry_recycle_name(p_kind text,p_snapshot jsonb) returns text
language sql immutable set search_path='' as $$
 select coalesce(p_snapshot->>'title',p_snapshot->>'name',
  concat_ws(' · ',coalesce(p_snapshot->>'_asset_title','특허'),coalesce(p_snapshot->>'event_date',p_snapshot->>'assessment_date',p_snapshot->>'valuation_date')))
$$;
revoke all on function private.registry_recycle_name(text,jsonb) from public,anon,authenticated;

create function private.registry_recycle_workspace(
 p_org uuid,p_kind text,p_query text,p_from date,p_to date,p_urgent boolean,p_expiring_order boolean,p_page integer
) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
 clock_now timestamptz:=statement_timestamp();
 query text:=lower(btrim(coalesce(p_query,'')));
 page_size constant integer:=40;
 total integer;
 page_number integer;
 urgent_count integer;
 listed jsonb;
begin
 perform private.registry_recycle_check_access(p_org);
 if length(query)>100 or p_page is null or p_page not between 1 and 1000000
    or (p_kind is not null and p_kind not in ('asset','family','portfolio','product','legal_event','valuation','royalty_dcf'))
    or (p_from is not null and p_to is not null and p_from>p_to) then
  raise exception 'invalid filters' using errcode='22023';
 end if;
 select count(*)::integer into urgent_count
 from private.registry_recycle_bin b
 where b.organization_id=p_org and b.deleted_at>clock_now-interval '30 days'
     and b.deleted_at<=clock_now-interval '27 days';

 -- Count the entire authorized matching set before selecting a page; there is no recent-200 cap.
 select count(*)::integer into total
 from private.registry_recycle_bin b
 where b.organization_id=p_org and b.deleted_at>clock_now-interval '30 days'
  and (p_kind is null or b.kind=p_kind)
  and (p_from is null or b.deleted_at>=p_from::timestamp at time zone 'Asia/Seoul')
  and (p_to is null or b.deleted_at< (p_to+1)::timestamp at time zone 'Asia/Seoul')
  and (not coalesce(p_urgent,false) or b.deleted_at<=clock_now-interval '27 days')
  and (query='' or strpos(lower(private.registry_recycle_name(b.kind,b.snapshot)),query)>0
    or strpos(b.record_id::text,query)>0
    or (b.kind='asset' and strpos(lower(coalesce(b.snapshot->>'application_number','')),query)>0));

 page_number:=least(p_page,greatest(1,(total+page_size-1)/page_size));
 select coalesce(jsonb_agg(to_jsonb(item) order by
   case when p_expiring_order then item.deleted_at end asc,
   case when not coalesce(p_expiring_order,false) then item.deleted_at end desc,
   item.id desc),'[]'::jsonb) into listed
 from (
  select b.id,b.kind,b.record_id,private.registry_recycle_name(b.kind,b.snapshot) as name,b.deleted_at,
   b.deleted_at+interval '30 days' as expires_at,
   case when b.kind='asset' then b.snapshot->>'application_number' end as application_number,
   case when b.kind='asset' then b.snapshot->>'jurisdiction' end as jurisdiction
  from private.registry_recycle_bin b
  where b.organization_id=p_org and b.deleted_at>clock_now-interval '30 days'
   and (p_kind is null or b.kind=p_kind)
   and (p_from is null or b.deleted_at>=p_from::timestamp at time zone 'Asia/Seoul')
   and (p_to is null or b.deleted_at< (p_to+1)::timestamp at time zone 'Asia/Seoul')
   and (not coalesce(p_urgent,false) or b.deleted_at<=clock_now-interval '27 days')
   and (query='' or strpos(lower(private.registry_recycle_name(b.kind,b.snapshot)),query)>0
     or strpos(b.record_id::text,query)>0
     or (b.kind='asset' and strpos(lower(coalesce(b.snapshot->>'application_number','')),query)>0))
  order by case when p_expiring_order then b.deleted_at end asc,
   case when not coalesce(p_expiring_order,false) then b.deleted_at end desc,b.id desc
  offset ((page_number-1)*page_size) limit page_size
 ) item;
 return jsonb_build_object('total',total,'urgentCount',urgent_count,'page',page_number,'rows',listed);
end;
$$;

create function private.registry_recycle_preview(p_org uuid,p_ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare clock_now timestamptz:=statement_timestamp(); reviewed jsonb;
begin
 perform private.registry_recycle_check_access(p_org);
 if p_ids is null or cardinality(p_ids) not between 1 and 12 or array_position(p_ids,null) is not null then
  raise exception 'invalid selection' using errcode='22023';
 end if;
 select coalesce(jsonb_agg(to_jsonb(item)||jsonb_build_object('dependency_archive_id',(
  select d.id from private.registry_recycle_bin d
  where d.organization_id=p_org and d.kind=item.dependency_kind and d.record_id::text=item.dependency_id
   and d.deleted_at>clock_now-interval '30 days'
  order by d.deleted_at desc,d.id desc limit 1
 )) order by item.id),'[]'::jsonb) into reviewed
 from (
  select b.id,b.kind,b.record_id,private.registry_recycle_name(b.kind,b.snapshot) as name,b.deleted_at,
   b.deleted_at+interval '30 days' as expires_at,
   case when b.kind='asset' then b.snapshot->>'application_number' end as application_number,
   case when b.kind='asset' then b.snapshot->>'jurisdiction' end as jurisdiction,
   case when b.kind='asset' then
    exists(select 1 from public.patent_assets a where a.organization_id=p_org
     and a.jurisdiction=b.snapshot->>'jurisdiction'
     and a.application_number_normalized=upper(regexp_replace(b.snapshot->>'application_number','[[:space:]]','','g')))
    else false end as duplicate_application,
   case when b.kind='asset' and b.snapshot->>'family_id' is not null
       and not exists(select 1 from public.patent_families f where f.organization_id=p_org and f.id=(b.snapshot->>'family_id')::uuid)
     then 'family'
    when b.kind in ('legal_event','valuation','royalty_dcf') and b.snapshot->>'asset_id' is not null
       and not exists(select 1 from public.patent_assets a where a.organization_id=p_org and a.id=(b.snapshot->>'asset_id')::uuid)
     then 'asset'
    else null end as dependency_kind,
   case when b.kind='asset' then b.snapshot->>'family_id'
     when b.kind in ('legal_event','valuation','royalty_dcf') then b.snapshot->>'asset_id' else null end as dependency_id,
   case when b.kind='valuation' and b.snapshot->>'model_id' is not null
    then not exists(select 1 from public.valuation_models m where m.organization_id=p_org and m.id=(b.snapshot->>'model_id')::uuid)
    else false end as model_missing,
   case b.kind
    when 'asset' then exists(select 1 from public.patent_assets a where a.organization_id=p_org and a.id=b.record_id)
    when 'family' then exists(select 1 from public.patent_families a where a.organization_id=p_org and a.id=b.record_id)
    when 'portfolio' then exists(select 1 from public.patent_portfolios a where a.organization_id=p_org and a.id=b.record_id)
    when 'product' then exists(select 1 from public.product_assets a where a.organization_id=p_org and a.id=b.record_id)
    when 'legal_event' then exists(select 1 from public.patent_legal_events a where a.organization_id=p_org and a.id=b.record_id)
    when 'valuation' then exists(select 1 from public.valuation_assessments a where a.organization_id=p_org and a.id=b.record_id)
    when 'royalty_dcf' then exists(select 1 from public.royalty_dcf_assessments a where a.organization_id=p_org and a.id=b.record_id)
    else true end as already_exists
  from private.registry_recycle_bin b where b.organization_id=p_org and b.id=any(p_ids)
   and b.deleted_at>clock_now-interval '30 days'
 ) item;
 return reviewed;
end;
$$;

revoke all on function private.registry_recycle_workspace(uuid,text,text,date,date,boolean,boolean,integer),
 private.registry_recycle_preview(uuid,uuid[]) from public,anon,authenticated;
grant execute on function private.registry_recycle_workspace(uuid,text,text,date,date,boolean,boolean,integer),
 private.registry_recycle_preview(uuid,uuid[]) to authenticated;

create function public.registry_recycle_workspace(
 p_org uuid,p_kind text,p_query text,p_from date,p_to date,p_urgent boolean,p_expiring_order boolean,p_page integer
) returns jsonb language sql stable security invoker set search_path='' as $$
 select private.registry_recycle_workspace(p_org,p_kind,p_query,p_from,p_to,p_urgent,p_expiring_order,p_page);
$$;
create function public.registry_recycle_preview(p_org uuid,p_ids uuid[]) returns jsonb
language sql stable security invoker set search_path='' as $$
 select private.registry_recycle_preview(p_org,p_ids);
$$;
revoke all on function public.registry_recycle_workspace(uuid,text,text,date,date,boolean,boolean,integer),
 public.registry_recycle_preview(uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.registry_recycle_workspace(uuid,text,text,date,date,boolean,boolean,integer),
 public.registry_recycle_preview(uuid,uuid[]) to authenticated;

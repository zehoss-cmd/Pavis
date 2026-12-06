-- Audit only the two internal asset masters, not related records or marketplace views.
-- Owner-managed, append-only for app users; no IP addresses, emails or historical field values.
create table private.asset_activity (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 asset_kind text not null check (asset_kind in ('patent','product')),
 asset_id uuid not null,
 event_kind text not null check (event_kind in ('viewed','created','saved','deleted','restored')),
 actor_id uuid,
 actor_label text,
 occurred_at timestamptz not null default clock_timestamp(),
 view_minute bigint,
 changed_fields text[] not null default '{}',
 check ((event_kind='viewed') = (view_minute is not null)),
 check (event_kind<>'viewed' or actor_id is not null)
);
alter table private.asset_activity enable row level security;
revoke all on private.asset_activity from public,anon,authenticated;
create index asset_activity_record on private.asset_activity(organization_id,asset_kind,asset_id,occurred_at desc,id desc);
create index asset_activity_by_kind on private.asset_activity(organization_id,asset_kind,asset_id,event_kind,occurred_at desc,id desc);
create unique index asset_activity_view_minute on private.asset_activity(organization_id,asset_kind,asset_id,actor_id,view_minute) where event_kind='viewed';

create function private.capture_asset_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 v_kind text:=case tg_table_name when 'patent_assets' then 'patent' else 'product' end;
 actor uuid:=auth.uid();
 row_data jsonb;
 previous_data jsonb;
 fields text[];
 event text;
begin
 if tg_op='DELETE' then
  row_data:=to_jsonb(old); event:='deleted';
 elsif tg_op='INSERT' then
  row_data:=to_jsonb(new);
  event:=case when exists(select 1 from private.registry_recycle_bin b
   where b.organization_id=new.organization_id and b.record_id=new.id and b.kind=case v_kind when 'patent' then 'asset' else 'product' end)
   then 'restored' else 'created' end;
 else
  row_data:=to_jsonb(new); previous_data:=to_jsonb(old); event:='saved';
  -- Explicit allowlists: ignore revision bumps, generated columns and true no-op saves.
  select array_agg(f order by idx) into fields
   from unnest(case v_kind when 'patent' then
     array['title','jurisdiction','family_id','application_number','publication_number','registration_number','rights_holder','inventors','filing_date','priority_date','legal_status','source','verified_date']
     else array['name','launch_year','revenue_year','revenue_amount','revenue_currency'] end) with ordinality as candidates(f,idx)
   where (row_data->f) is distinct from (previous_data->f);
  if fields is null then return null; end if;
 end if;
 insert into private.asset_activity(organization_id,asset_kind,asset_id,event_kind,actor_id,actor_label,changed_fields)
 values((row_data->>'organization_id')::uuid,v_kind,(row_data->>'id')::uuid,event,actor,
        (select p.display_name from public.profiles p where p.user_id=actor),coalesce(fields,'{}'));
 return null;
end $$;
revoke all on function private.capture_asset_activity() from public,anon,authenticated;
create trigger asset_activity_capture after insert or update or delete on public.patent_assets
 for each row execute function private.capture_asset_activity();
create trigger asset_activity_capture after insert or update or delete on public.product_assets
 for each row execute function private.capture_asset_activity();

-- Both endpoints independently re-check active organization membership and asset ownership.
create function private.asset_activity_role(p_org uuid,p_kind text,p_asset uuid) returns text
language plpgsql stable security definer set search_path='' as $$
declare member_role text;
begin
 select m.role into member_role from public.organization_members m
 where m.organization_id=p_org and m.user_id=auth.uid() and m.status='active';
 if member_role is null or p_kind is null or p_kind not in ('patent','product')
 or (p_kind='patent' and not exists(select 1 from public.patent_assets a where a.organization_id=p_org and a.id=p_asset))
 or (p_kind='product' and not exists(select 1 from public.product_assets a where a.organization_id=p_org and a.id=p_asset))
 then raise exception 'asset unavailable' using errcode='42501'; end if;
 return member_role;
end $$;
revoke all on function private.asset_activity_role(uuid,text,uuid) from public,anon,authenticated;

create function private.log_asset_view(p_org uuid,p_kind text,p_asset uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); moment timestamptz:=clock_timestamp();
begin
 perform private.asset_activity_role(p_org,p_kind,p_asset);
 insert into private.asset_activity(organization_id,asset_kind,asset_id,event_kind,actor_id,actor_label,occurred_at,view_minute)
 values(p_org,p_kind,p_asset,'viewed',actor,(select p.display_name from public.profiles p where p.user_id=actor),
        moment,floor(extract(epoch from moment)/60)::bigint)
 on conflict (organization_id,asset_kind,asset_id,actor_id,view_minute) where event_kind='viewed' do nothing;
end $$;
create function public.log_asset_view(p_org uuid,p_kind text,p_asset uuid) returns void
language sql security invoker set search_path='' as $$ select private.log_asset_view(p_org,p_kind,p_asset); $$;
revoke all on function private.log_asset_view(uuid,text,uuid), public.log_asset_view(uuid,text,uuid) from public,anon,authenticated;
grant execute on function private.log_asset_view(uuid,text,uuid), public.log_asset_view(uuid,text,uuid) to authenticated;

create function private.asset_last_saved(p_org uuid,p_kind text,p_asset uuid)
returns table(occurred_at timestamptz,actor_id uuid,actor_label text)
language plpgsql stable security definer set search_path='' as $$
declare member_role text:=private.asset_activity_role(p_org,p_kind,p_asset);
begin
 return query select a.occurred_at,case when member_role='admin' then a.actor_id end,
    case when member_role='admin' then a.actor_label end
 from private.asset_activity a where a.organization_id=p_org and a.asset_kind=p_kind and a.asset_id=p_asset and a.event_kind='saved'
 order by a.occurred_at desc,a.id desc limit 1;
end $$;
create function public.asset_last_saved(p_org uuid,p_kind text,p_asset uuid)
returns table(occurred_at timestamptz,actor_id uuid,actor_label text)
language sql stable security invoker set search_path='' as $$ select * from private.asset_last_saved(p_org,p_kind,p_asset); $$;
revoke all on function private.asset_last_saved(uuid,text,uuid), public.asset_last_saved(uuid,text,uuid) from public,anon,authenticated;
grant execute on function private.asset_last_saved(uuid,text,uuid), public.asset_last_saved(uuid,text,uuid) to authenticated;

create function private.list_asset_activity(p_org uuid,p_kind text,p_asset uuid,p_filter text,p_before_time timestamptz,p_before_id uuid)
returns table(id uuid,event_kind text,occurred_at timestamptz,actor_id uuid,actor_label text,changed_fields text[])
language plpgsql stable security definer set search_path='' as $$
begin
 if private.asset_activity_role(p_org,p_kind,p_asset)<>'admin' then raise exception 'not authorized' using errcode='42501'; end if;
 if p_filter is null or p_filter not in ('all','viewed','changes') or ((p_before_time is null)<>(p_before_id is null))
 then raise exception 'invalid activity filter' using errcode='22023'; end if;
 return query select a.id,a.event_kind,a.occurred_at,a.actor_id,a.actor_label,a.changed_fields
 from private.asset_activity a
 where a.organization_id=p_org and a.asset_kind=p_kind and a.asset_id=p_asset
   and (p_filter='all' or (p_filter='viewed' and a.event_kind='viewed') or (p_filter='changes' and a.event_kind<>'viewed'))
   and (p_before_time is null or (a.occurred_at,a.id)<(p_before_time,p_before_id))
 order by a.occurred_at desc,a.id desc limit 26;
end $$;
create function public.list_asset_activity(p_org uuid,p_kind text,p_asset uuid,p_filter text,p_before_time timestamptz,p_before_id uuid)
returns table(id uuid,event_kind text,occurred_at timestamptz,actor_id uuid,actor_label text,changed_fields text[])
language sql stable security invoker set search_path='' as $$
 select * from private.list_asset_activity(p_org,p_kind,p_asset,p_filter,p_before_time,p_before_id);
$$;
revoke all on function private.list_asset_activity(uuid,text,uuid,text,timestamptz,uuid), public.list_asset_activity(uuid,text,uuid,text,timestamptz,uuid) from public,anon,authenticated;
grant execute on function private.list_asset_activity(uuid,text,uuid,text,timestamptz,uuid), public.list_asset_activity(uuid,text,uuid,text,timestamptz,uuid) to authenticated;

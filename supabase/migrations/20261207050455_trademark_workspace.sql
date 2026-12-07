-- One record per trademark filing/right and jurisdiction. Access stays inside the owning organization.
create table public.trademark_assets (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 mark_name text not null check (mark_name=btrim(mark_name) and char_length(mark_name) between 1 and 200),
 mark_type text not null default 'word' check (mark_type in ('word','figurative','combined','other')),
 jurisdiction text not null check (jurisdiction in ('KR','US','JP','CN','EU','GB','CA','AU','TW','VN','SG','WO','ZZ')),
 status text not null default 'draft' check (status in ('draft','filed','examination','registered','refused','withdrawn','expired')),
 management_number text check (management_number=btrim(management_number) and char_length(management_number) between 1 and 80),
 application_number text check (application_number=btrim(application_number) and char_length(application_number) between 1 and 80),
 registration_number text check (registration_number=btrim(registration_number) and char_length(registration_number) between 1 and 80),
 owner_name text check (owner_name=btrim(owner_name) and char_length(owner_name) between 1 and 200),
 nice_classes smallint[] not null default '{}' check (cardinality(nice_classes)<=45 and case
   when coalesce(array_ndims(nice_classes),1)=1 then array_position(nice_classes,null::smallint) is null and nice_classes <@
    '{1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45}'::smallint[]
   else false end),
 filing_date date,
 registration_date date,
 renewal_date date,
 goods_services text check (char_length(goods_services)<=6000),
 notes text check (char_length(notes)<=4000),
 search_text text generated always as (
   mark_name||' '||coalesce(owner_name,'')||' '||coalesce(management_number,'')||' '||coalesce(application_number,'')||' '||coalesce(registration_number,'')
 ) stored,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check (filing_date is null or registration_date is null or filing_date<=registration_date),
 check (renewal_date is null or coalesce(registration_date,filing_date) is null or coalesce(registration_date,filing_date)<=renewal_date)
);
create index trademark_assets_org_updated on public.trademark_assets(organization_id,updated_at desc,id desc);
create unique index trademark_assets_application_unique on public.trademark_assets(organization_id,jurisdiction,upper(regexp_replace(application_number,'[[:space:]]','','g')))
 where application_number is not null and jurisdiction <> 'ZZ';
create unique index trademark_assets_registration_unique on public.trademark_assets(organization_id,jurisdiction,upper(regexp_replace(registration_number,'[[:space:]]','','g')))
 where registration_number is not null and jurisdiction <> 'ZZ';

alter table public.trademark_assets enable row level security;
revoke all on public.trademark_assets from public,anon,authenticated;
grant select on public.trademark_assets to authenticated;
grant insert(organization_id,mark_name,mark_type,jurisdiction,status,management_number,application_number,registration_number,owner_name,nice_classes,filing_date,registration_date,renewal_date,goods_services,notes) on public.trademark_assets to authenticated;
grant update(mark_name,mark_type,jurisdiction,status,management_number,application_number,registration_number,owner_name,nice_classes,filing_date,registration_date,renewal_date,goods_services,notes) on public.trademark_assets to authenticated;
create policy trademark_read on public.trademark_assets for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_assets.organization_id and m.user_id=(select auth.uid()) and m.status='active')
);
create policy trademark_insert on public.trademark_assets for insert to authenticated with check (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_assets.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
);
create policy trademark_update on public.trademark_assets for update to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_assets.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_assets.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
);

create function private.trademark_stamp() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then new.created_by:=auth.uid();
 else new.updated_at:=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond'); end if;
 return new;
end $$;
revoke all on function private.trademark_stamp() from public,anon,authenticated;
create trigger trademark_stamp before insert or update on public.trademark_assets for each row execute function private.trademark_stamp();

create function private.trademark_audit_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
 if tg_op='INSERT' or (to_jsonb(old)-'updated_at') is distinct from (to_jsonb(new)-'updated_at') then
  insert into public.audit_logs(organization_id,actor_user_id,action,target_id)
   values(new.organization_id,auth.uid(),case when tg_op='INSERT' then 'trademark.asset.created' else 'trademark.asset.updated' end,new.id);
 end if;
 return new;
end $$;
revoke all on function private.trademark_audit_change() from public,anon,authenticated;
create trigger trademark_audit_change after insert or update on public.trademark_assets for each row execute function private.trademark_audit_change();

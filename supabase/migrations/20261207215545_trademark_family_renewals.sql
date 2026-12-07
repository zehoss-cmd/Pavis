-- A trademark family is private to its organization. Existing marks can remain unassigned.
set local lock_timeout = '5s';
create table public.trademark_families (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 name text not null check (name=btrim(name) and char_length(name) between 1 and 120),
 description text check (char_length(description)<=2000),
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(organization_id,id)
);
create unique index trademark_families_name_unique on public.trademark_families(organization_id, lower(name));
alter table public.trademark_families enable row level security;
revoke all on public.trademark_families from public,anon,authenticated;
grant select on public.trademark_families to authenticated;
grant insert(organization_id,name,description) on public.trademark_families to authenticated;
grant update(name,description) on public.trademark_families to authenticated;

create policy trademark_family_read on public.trademark_families for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_families.organization_id and m.user_id=(select auth.uid()) and m.status='active')
);
create policy trademark_family_insert on public.trademark_families for insert to authenticated with check (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_families.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
);
create policy trademark_family_update on public.trademark_families for update to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_families.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=trademark_families.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
);
create trigger trademark_family_stamp before insert or update on public.trademark_families for each row execute function private.trademark_stamp();

alter table public.trademark_assets add column family_id uuid,
 add constraint trademark_assets_family_fk foreign key(organization_id,family_id) references public.trademark_families(organization_id,id) on delete restrict;
grant insert(family_id),update(family_id) on public.trademark_assets to authenticated;
create index trademark_assets_family_lookup on public.trademark_assets(organization_id,family_id) where family_id is not null;
create index trademark_assets_registered_renewal on public.trademark_assets(organization_id,renewal_date) where status='registered';

create function private.trademark_family_audit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
 if tg_op='INSERT' or (to_jsonb(old)-'updated_at') is distinct from (to_jsonb(new)-'updated_at') then
  insert into public.audit_logs(organization_id,actor_user_id,action,target_id)
   values(new.organization_id,auth.uid(),case when tg_op='INSERT' then 'trademark.family.created' else 'trademark.family.updated' end,new.id);
 end if;
 return new;
end $$;
revoke all on function private.trademark_family_audit() from public,anon,authenticated;
create trigger trademark_family_audit after insert or update on public.trademark_families for each row execute function private.trademark_family_audit();

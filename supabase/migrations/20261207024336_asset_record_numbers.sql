-- Immutable 18-digit internal record numbers; the existing UUIDs and references remain canonical.
set local lock_timeout = '5s';

create table private.asset_record_numbers (
 record_key bytea primary key,
 record_number text not null unique check (record_number collate "C" ~ '^[0-9]{18}$')
);
alter table private.asset_record_numbers enable row level security;
revoke all on private.asset_record_numbers from public, anon, authenticated;

create function private.reserve_asset_record_number(asset_table text, org_id uuid, asset_id uuid)
returns text language plpgsql set search_path = '' as $$
declare
 -- Retain only a digest of the stable scope, not raw organization or asset identifiers.
 scope_key bytea := sha256(convert_to(asset_table || ':' || org_id::text || ':' || asset_id::text, 'UTF8'));
 uuid_text text;
 random_value bigint;
 chosen text;
begin
 for attempt in 1..128 loop
  select r.record_number into chosen from private.asset_record_numbers r where r.record_key = scope_key;
  if found then return chosen; end if;
  uuid_text := gen_random_uuid()::text;
  -- Sixty random bits, omitting UUID version and variant bits. Reject to avoid modulo bias.
  random_value := ('x' || substr(uuid_text,1,8) || substr(uuid_text,10,4) || substr(uuid_text,16,3))::bit(60)::bigint;
  if random_value >= 1000000000000000000 then continue; end if;
  insert into private.asset_record_numbers(record_key, record_number)
  values(scope_key, lpad(random_value::text,18,'0'))
  on conflict do nothing returning record_number into chosen;
  if found then return chosen; end if;
 end loop;
 raise exception 'could not allocate an asset record number';
end $$;
revoke all on function private.reserve_asset_record_number(text,uuid,uuid) from public, anon, authenticated;

alter table public.patent_assets add column record_number text;
alter table public.product_assets add column record_number text;

-- Do not record a user edit, advance revisions, or generate revenue history for a migration-only backfill.
-- Keep the existing enable/disable modes; no concurrent writers can see the temporary modes.
do $$
declare
 asset regclass;
 trigger_def record;
 active_triggers jsonb;
begin
 foreach asset in array array['public.patent_assets'::regclass,'public.product_assets'::regclass] loop
  select jsonb_agg(jsonb_build_object('name',tgname,'mode',tgenabled)) into active_triggers
  from pg_trigger where tgrelid = asset and not tgisinternal and tgenabled <> 'D';
  execute format('alter table %s disable trigger user',asset);
  execute format('update %s set record_number = private.reserve_asset_record_number(%L,organization_id,id) where record_number is null',
   asset, (select relname from pg_class where oid=asset));
  for trigger_def in select * from jsonb_to_recordset(coalesce(active_triggers,'[]'::jsonb)) as t(name text,mode text) loop
   execute format('alter table %s enable %strigger %I',asset,
    case trigger_def.mode when 'A' then 'always ' when 'R' then 'replica ' else '' end,trigger_def.name);
  end loop;
 end loop;
end $$;

alter table public.patent_assets alter column record_number set not null,
 add constraint patent_asset_record_number_format check (record_number collate "C" ~ '^[0-9]{18}$'),
 add constraint patent_asset_record_number_unique unique(record_number);
alter table public.product_assets alter column record_number set not null,
 add constraint product_asset_record_number_format check (record_number collate "C" ~ '^[0-9]{18}$'),
 add constraint product_asset_record_number_unique unique(record_number);

create function private.assign_asset_record_number() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null then
  raise exception 'authentication required' using errcode='42501';
 end if;
 -- Existing asset INSERT policies still authorize the write. A rejected write rolls back its reservation.
 -- Restoration uses the same org, table and UUID, and therefore recovers its original number.
 new.record_number := private.reserve_asset_record_number(tg_table_name,new.organization_id,new.id);
 return new;
end $$;
revoke all on function private.assign_asset_record_number() from public, anon, authenticated;

create function private.keep_asset_record_number() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.record_number is distinct from old.record_number then
  raise exception 'asset record number is immutable' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function private.keep_asset_record_number() from public, anon, authenticated;

create trigger asset_record_number_assign before insert on public.patent_assets
 for each row execute function private.assign_asset_record_number();
create trigger asset_record_number_assign before insert on public.product_assets
 for each row execute function private.assign_asset_record_number();
create trigger asset_record_number_immutable before update on public.patent_assets
 for each row execute function private.keep_asset_record_number();
create trigger asset_record_number_immutable before update on public.product_assets
 for each row execute function private.keep_asset_record_number();

comment on column public.patent_assets.record_number is 'Immutable internal 18-digit text identifier; not a credential or patent number.';
comment on column public.product_assets.record_number is 'Immutable internal 18-digit text identifier; not a credential or product code.';

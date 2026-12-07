begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('cb100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','mark-admin@example.invalid'),
 ('cb100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','mark-viewer@example.invalid'),
 ('cb100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','mark-other@example.invalid');
insert into public.organizations(id,name) values ('cb200000-0000-4000-8000-000000000001','Trademarks A'),('cb200000-0000-4000-8000-000000000002','Trademarks B');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('cb200000-0000-4000-8000-000000000001','cb100000-0000-4000-8000-000000000001','admin','active'),
 ('cb200000-0000-4000-8000-000000000001','cb100000-0000-4000-8000-000000000002','viewer','active'),
 ('cb200000-0000-4000-8000-000000000002','cb100000-0000-4000-8000-000000000003','ip_manager','active');
set local role authenticated;
select set_config('request.jwt.claim.sub','cb100000-0000-4000-8000-000000000001',true);
do $$
declare org constant uuid:='cb200000-0000-4000-8000-000000000001'; mark uuid; stamp timestamptz; touched integer;
begin
 insert into public.trademark_assets(organization_id,mark_name,jurisdiction,application_number,nice_classes,notes)
 values(org,'Test Brand','KR','TM 0042',array[9,35]::smallint[],'Private note') returning id,updated_at into mark,stamp;
 if not exists(select 1 from public.trademark_assets where id=mark and search_text ilike '%0042%') then raise exception 'search does not find application number'; end if;
 begin
  insert into public.trademark_assets(organization_id,mark_name,jurisdiction,application_number) values(org,'Duplicate','KR','tm0042');
  raise exception 'duplicate accepted';
 exception when unique_violation then null; end;
 begin
  insert into public.trademark_assets(organization_id,mark_name,jurisdiction,nice_classes) values(org,'Invalid class','KR',array[46]::smallint[]);
  raise exception 'invalid class accepted';
 exception when check_violation then null; end;
 begin
  insert into public.trademark_assets(organization_id,mark_name,jurisdiction,filing_date,renewal_date) values(org,'Invalid date','KR','2025-02-01','2025-01-01');
  raise exception 'invalid date accepted';
 exception when check_violation then null; end;
 update public.trademark_assets set status='filed' where id=mark and updated_at=stamp;
 get diagnostics touched=row_count;
 if touched<>1 then raise exception 'normal save failed'; end if;
 update public.trademark_assets set status='registered' where id=mark and updated_at=stamp;
 get diagnostics touched=row_count;
 if touched<>0 then raise exception 'stale save updated the record'; end if;
 if (select count(*) from public.audit_logs where target_id=mark and action in ('trademark.asset.created','trademark.asset.updated'))<>2 then raise exception 'creation or change audit missing'; end if;
 perform set_config('test.trademark_id',mark::text,true);
end $$;

select set_config('request.jwt.claim.sub','cb100000-0000-4000-8000-000000000002',true);
do $$
declare mark uuid:=current_setting('test.trademark_id')::uuid;
begin
 if not exists(select 1 from public.trademark_assets where id=mark and status='filed') then raise exception 'viewer cannot read own org'; end if;
 update public.trademark_assets set status='registered' where id=mark;
 if found then raise exception 'viewer edited trademark'; end if;
 begin
  insert into public.trademark_assets(organization_id,mark_name,jurisdiction) values('cb200000-0000-4000-8000-000000000001','Viewer write','KR');
  raise exception 'viewer created trademark';
 exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub','cb100000-0000-4000-8000-000000000003',true);
do $$
begin
 if exists(select 1 from public.trademark_assets where id=current_setting('test.trademark_id')::uuid) then raise exception 'foreign organization read trademark'; end if;
 insert into public.trademark_assets(organization_id,mark_name,jurisdiction,application_number)
 values('cb200000-0000-4000-8000-000000000002','Own organization','KR','TM 0042');
end $$;
reset role;
do $$ begin
 if has_table_privilege('anon','public.trademark_assets','select') then raise exception 'anonymous select granted'; end if;
end $$;
rollback;

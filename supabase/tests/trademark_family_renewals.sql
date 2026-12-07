begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('ce100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-a@example.invalid'),
 ('ce100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-b@example.invalid'),
 ('ce100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-c@example.invalid');
insert into public.organizations(id,name) values ('ce200000-0000-4000-8000-000000000001','Family Org A'),('ce200000-0000-4000-8000-000000000002','Family Org B');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('ce200000-0000-4000-8000-000000000001','ce100000-0000-4000-8000-000000000001','admin','active'),
 ('ce200000-0000-4000-8000-000000000002','ce100000-0000-4000-8000-000000000002','admin','active'),
 ('ce200000-0000-4000-8000-000000000001','ce100000-0000-4000-8000-000000000003','viewer','active');
set local role authenticated;
select set_config('request.jwt.claim.sub','ce100000-0000-4000-8000-000000000001',true);
insert into public.trademark_families(organization_id,name) values ('ce200000-0000-4000-8000-000000000001','North Star')
 returning set_config('test.mark_family',id::text,true);
do $$
declare mark uuid; fam uuid:=current_setting('test.mark_family')::uuid;
begin
 insert into public.trademark_assets(organization_id,mark_name,jurisdiction,family_id,status,renewal_date)
  values('ce200000-0000-4000-8000-000000000001','North Star KR','KR',fam,'registered','2027-01-01') returning id into mark;
 if not exists(select 1 from public.trademark_assets where id=mark and family_id=fam) then raise exception 'valid link missing'; end if;
 update public.trademark_assets set family_id=null where id=mark;
 if not exists(select 1 from public.trademark_assets where id=mark and family_id is null) then raise exception 'detach deleted record or kept link'; end if;
 update public.trademark_families set description='Internal note' where id=fam;
 if (select count(*) from public.audit_logs where target_id=fam and action in ('trademark.family.created','trademark.family.updated'))<>2 then raise exception 'family audit lost'; end if;
 begin
  insert into public.trademark_families(organization_id,name) values ('ce200000-0000-4000-8000-000000000001','NORTH STAR');
  raise exception 'duplicate business family name accepted';
 exception when unique_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','ce100000-0000-4000-8000-000000000002',true);
do $$
declare fam uuid:=current_setting('test.mark_family')::uuid;
begin
 if exists(select 1 from public.trademark_families where id=fam) then raise exception 'foreign family disclosed'; end if;
 begin
  insert into public.trademark_assets(organization_id,mark_name,jurisdiction,family_id) values('ce200000-0000-4000-8000-000000000002','Cross org','KR',fam);
  raise exception 'foreign family linked';
 exception when foreign_key_violation then null; end;
 insert into public.trademark_families(organization_id,name) values ('ce200000-0000-4000-8000-000000000002','North Star');
end $$;
select set_config('request.jwt.claim.sub','ce100000-0000-4000-8000-000000000003',true);
do $$ begin
 if not exists(select 1 from public.trademark_families where id=current_setting('test.mark_family')::uuid) then raise exception 'own-org viewer cannot read'; end if;
 update public.trademark_families set name='Invalid viewer rename' where id=current_setting('test.mark_family')::uuid;
 if found then raise exception 'viewer renamed family'; end if;
end $$;
reset role;
do $$ begin
 if has_table_privilege('anon','public.trademark_families','select') then raise exception 'anonymous family select granted'; end if;
end $$;
rollback;

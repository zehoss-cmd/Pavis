begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('ba100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','number-a@example.invalid'),
 ('ba100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','number-b@example.invalid');
insert into public.organizations(id,name) values
 ('ba200000-0000-4000-8000-000000000001','Number A'),
 ('ba200000-0000-4000-8000-000000000002','Number B');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('ba200000-0000-4000-8000-000000000001','ba100000-0000-4000-8000-000000000001','admin','active'),
 ('ba200000-0000-4000-8000-000000000002','ba100000-0000-4000-8000-000000000002','admin','active');

set local role authenticated;
select set_config('request.jwt.claim.sub','ba100000-0000-4000-8000-000000000001',true);
do $$
declare
 org constant uuid := 'ba200000-0000-4000-8000-000000000001';
 patent_id uuid; product_id uuid; trash_id uuid; patent_no text; product_no text;
begin
 insert into public.patent_assets(organization_id,title,jurisdiction)
 values(org,'Patent A','KR') returning id,record_number into patent_id,patent_no;
 insert into public.product_assets(organization_id,name)
 values(org,'Product A') returning id,record_number into product_id,product_no;
 insert into public.patent_assets(organization_id,title,jurisdiction)
 values(org,'Bulk A','US'),(org,'Bulk B','JP');
 if patent_no !~ '^[0-9]{18}$' or product_no !~ '^[0-9]{18}$' or
   (select count(distinct n) from (select record_number n from public.patent_assets where organization_id=org
    union all select record_number from public.product_assets where organization_id=org) a) <> 4
 then raise exception 'missing, invalid or duplicate asset record number'; end if;
 begin
  insert into public.product_assets(organization_id,name,record_number) values(org,'Injected','123456789012345678');
  raise exception 'authenticated insert can choose a record number';
 exception when insufficient_privilege then null; end;
 begin
  update public.patent_assets set record_number=product_no where id=patent_id;
  raise exception 'authenticated edit can change a record number';
 exception when insufficient_privilege then null; end;
 begin
  perform private.reserve_asset_record_number('patent_assets',org,patent_id);
  raise exception 'authenticated caller can access allocator';
 exception when insufficient_privilege then null; end;
 begin
  perform record_number from private.asset_record_numbers;
  raise exception 'authenticated caller can read registry';
 exception when insufficient_privilege then null; end;
 update public.patent_assets set title='Patent edited' where id=patent_id;
 update public.product_assets set name='Product edited' where id=product_id;
 if (select record_number from public.patent_assets where id=patent_id) is distinct from patent_no
 or (select record_number from public.product_assets where id=product_id) is distinct from product_no
 then raise exception 'editing changed a record number'; end if;
 delete from public.patent_assets where id=patent_id;
 select id into strict trash_id from public.registry_recycle_list(org) where record_id=patent_id;
 perform public.registry_recycle_restore(org,trash_id);
 delete from public.product_assets where id=product_id;
 select id into strict trash_id from public.registry_recycle_list(org) where record_id=product_id;
 perform public.registry_recycle_restore(org,trash_id);
 if (select record_number from public.patent_assets where id=patent_id) is distinct from patent_no
 or (select record_number from public.product_assets where id=product_id) is distinct from product_no
 then raise exception 'restoration changed a record number'; end if;
 perform set_config('test.number.patent',patent_no,true);
 perform set_config('test.number.product',product_no,true);
end $$;

select set_config('request.jwt.claim.sub','ba100000-0000-4000-8000-000000000002',true);
do $$
declare n text;
begin
 if exists (select 1 from public.patent_assets where record_number=current_setting('test.number.patent'))
 or exists (select 1 from public.product_assets where record_number=current_setting('test.number.product'))
 then raise exception 'foreign organization can see a record number'; end if;
 insert into public.product_assets(organization_id,name)
 values('ba200000-0000-4000-8000-000000000002','Other org') returning record_number into n;
 if n !~ '^[0-9]{18}$' or n in (current_setting('test.number.patent'),current_setting('test.number.product'))
 then raise exception 'invalid or duplicate number across organizations'; end if;
end $$;

reset role;
do $$
begin
 begin
  update public.product_assets set record_number='123456789012345678' where record_number=current_setting('test.number.product');
  raise exception 'privileged editor changed a record number';
 exception when check_violation then null; end;
 begin
  insert into private.asset_record_numbers(record_key,record_number) values(decode('42','hex'),current_setting('test.number.patent'));
  raise exception 'registry allowed a duplicate record number';
 exception when unique_violation then null; end;
 if has_column_privilege('anon','public.patent_assets','record_number','SELECT')
 or has_column_privilege('anon','public.product_assets','record_number','SELECT')
 then raise exception 'anonymous caller granted record number access'; end if;
end $$;
rollback;

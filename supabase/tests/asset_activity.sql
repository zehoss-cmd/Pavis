begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('ab100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','log-admin@example.invalid'),
 ('ab100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','log-editor@example.invalid'),
 ('ab100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','log-other@example.invalid'),
 ('ab100000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','log-inactive@example.invalid');
insert into public.organizations(id,name) values ('ab200000-0000-4000-8000-000000000001','Activity A'),('ab200000-0000-4000-8000-000000000002','Activity B');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('ab200000-0000-4000-8000-000000000001','ab100000-0000-4000-8000-000000000001','admin','active'),
 ('ab200000-0000-4000-8000-000000000001','ab100000-0000-4000-8000-000000000002','ip_manager','active'),
 ('ab200000-0000-4000-8000-000000000002','ab100000-0000-4000-8000-000000000003','admin','active'),
 ('ab200000-0000-4000-8000-000000000001','ab100000-0000-4000-8000-000000000004','admin','inactive');
select set_config('test.audit_org','ab200000-0000-4000-8000-000000000001',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','ab100000-0000-4000-8000-000000000001',true);
insert into public.patent_assets(organization_id,title,jurisdiction) values(current_setting('test.audit_org')::uuid,'Original patent','KR') returning set_config('test.audit_patent',id::text,true);
insert into public.product_assets(organization_id,name) values(current_setting('test.audit_org')::uuid,'Original product') returning set_config('test.audit_product',id::text,true);
select public.log_asset_view(current_setting('test.audit_org')::uuid,'patent',current_setting('test.audit_patent')::uuid);
select set_config('request.jwt.claim.sub','ab100000-0000-4000-8000-000000000002',true);
insert into public.profiles(user_id,display_name) values(auth.uid(),'IP Editor');
do $$
declare org uuid:=current_setting('test.audit_org')::uuid; patent uuid:=current_setting('test.audit_patent')::uuid; product uuid:=current_setting('test.audit_product')::uuid;
begin
 perform public.log_asset_view(org,'patent',patent);
 update public.patent_assets set title='Private patent title',verified_date='2026-12-06' where id=patent;
 update public.product_assets set name='Private product name' where id=product;
 update public.product_assets set name=name where id=product;
 begin
  update public.product_assets set name='Rollback product' where id=product;
  raise exception using errcode='P7777',message='rollback';
 exception when sqlstate 'P7777' then null; end;
 if not exists(select 1 from public.asset_last_saved(org,'patent',patent) where occurred_at is not null and actor_id is null and actor_label is null)
 then raise exception 'summary leaked actor or lost latest timestamp'; end if;
 begin perform public.list_asset_activity(org,'patent',patent,'all',null,null); raise exception 'nonadmin read history'; exception when insufficient_privilege then null; end;
 begin insert into private.asset_activity(organization_id,asset_kind,asset_id,event_kind) values(org,'patent',patent,'saved'); raise exception 'user injected save'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','ab100000-0000-4000-8000-000000000003',true);
do $$ declare org uuid:=current_setting('test.audit_org')::uuid; patent uuid:=current_setting('test.audit_patent')::uuid; begin
 begin perform public.log_asset_view(org,'patent',patent); raise exception 'other org logged a view'; exception when insufficient_privilege then null; end;
 begin perform public.asset_last_saved(org,'patent',patent); raise exception 'other org read summary'; exception when insufficient_privilege then null; end;
 begin perform public.list_asset_activity(org,'patent',patent,'all',null,null); raise exception 'other org read history'; exception when insufficient_privilege then null; end;
 begin perform public.log_asset_view('ab200000-0000-4000-8000-000000000002','patent',patent); raise exception 'mismatched tenant/asset accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','ab100000-0000-4000-8000-000000000004',true);
do $$ begin
 begin perform public.list_asset_activity(current_setting('test.audit_org')::uuid,'patent',current_setting('test.audit_patent')::uuid,'all',null,null); raise exception 'inactive admin read history'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','ab100000-0000-4000-8000-000000000001',true);
do $$
declare org uuid:=current_setting('test.audit_org')::uuid; patent uuid:=current_setting('test.audit_patent')::uuid; product uuid:=current_setting('test.audit_product')::uuid; t timestamptz; e uuid; trash uuid;
begin
 if (select count(*) from public.list_asset_activity(org,'patent',patent,'viewed',null,null))<>2 then raise exception 'expected one view per actor'; end if;
 if (select count(*) from public.list_asset_activity(org,'patent',patent,'changes',null,null))<>2 then raise exception 'expected registration and one actual save'; end if;
 if not exists(select 1 from public.list_asset_activity(org,'patent',patent,'changes',null,null)
  where event_kind='saved' and actor_label='IP Editor' and changed_fields=array['title','verified_date'])
 then raise exception 'bad patent actor or change list'; end if;
 if (select count(*) from public.list_asset_activity(org,'product',product,'changes',null,null) where event_kind='saved')<>1
 then raise exception 'no-op / rollback generated an event'; end if;
 select occurred_at,id into t,e from public.list_asset_activity(org,'product',product,'all',null,null) where event_kind='saved';
 if (select occurred_at from public.asset_last_saved(org,'product',product))<>t then raise exception 'incorrect final edit time'; end if;
 if (select count(*) from public.list_asset_activity(org,'product',product,'all',t,e) where event_kind='created')<>1 then raise exception 'cursor lost older rows'; end if;
 delete from public.product_assets where id=product;
 select id into trash from public.registry_recycle_list(org) where record_id=product and kind='product';
 perform public.registry_recycle_restore(org,trash);
 if (select count(*) from public.list_asset_activity(org,'product',product,'changes',null,null) where event_kind in ('deleted','restored'))<>2
 then raise exception 'missing lifecycle events'; end if;
 if (select occurred_at from public.asset_last_saved(org,'product',product))<>t then raise exception 'lifecycle event moved final edit time'; end if;
end $$;
reset role;
-- Verify duplicate event insertion is blocked within an identical minute bucket, independent of test clock boundary.
do $$ declare source_row private.asset_activity%rowtype; begin
 select * into source_row from private.asset_activity where event_kind='viewed' and organization_id=current_setting('test.audit_org')::uuid limit 1;
 begin
  insert into private.asset_activity(organization_id,asset_kind,asset_id,event_kind,actor_id,view_minute)
  values(source_row.organization_id,source_row.asset_kind,source_row.asset_id,'viewed',source_row.actor_id,source_row.view_minute);
  raise exception 'duplicate minute allowed';
 exception when unique_violation then null; end;
end $$;
rollback;

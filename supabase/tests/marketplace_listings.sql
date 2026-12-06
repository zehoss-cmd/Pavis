begin;
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,created_at,updated_at)
select ('93000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'00000000-0000-0000-0000-000000000000',
       'authenticated','authenticated','market-test-'||i||'@example.invalid','',now(),now()
from generate_series(1,6) i;
insert into public.organizations(id,name) values
('93100000-0000-4000-8000-000000000001','Confidential Company A'),
('93100000-0000-4000-8000-000000000002','Buyer Company B');
insert into public.organization_members(organization_id,user_id,role,status)
select case when v.i=2 then '93100000-0000-4000-8000-000000000002'::uuid else '93100000-0000-4000-8000-000000000001'::uuid end,
 ('93000000-0000-4000-8000-'||lpad(v.i::text,12,'0'))::uuid,v.role,v.status
from (values (1,'admin','active'),(2,'admin','active'),(3,'ip_manager','active'),(4,'viewer','active'),(5,'admin','inactive')) v(i,role,status);

set local role authenticated;
select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000001',true);
insert into public.patent_assets(organization_id,title,jurisdiction,legal_status,application_number,publication_number,registration_number,rights_holder,inventors)
values('93100000-0000-4000-8000-000000000001','Internal Exact Patent Name','KR','granted','INT-APP-222','INT-PUB-333','INT-REG-444','Hidden Rights Holder','Hidden Inventor')
returning set_config('test.market_asset',id::text,true);
insert into public.patent_assets(organization_id,title,jurisdiction,legal_status)
values('93100000-0000-4000-8000-000000000001','Undisclosed Pending Application','KR','pending')
returning set_config('test.market_unpublished',id::text,true);
insert into public.patent_assets(organization_id,title,jurisdiction,legal_status,publication_number)
values('93100000-0000-4000-8000-000000000001','Published Pending Application','KR','pending','INT-PUB-555')
returning set_config('test.market_pending',id::text,true);
select set_config('test.market_org','93100000-0000-4000-8000-000000000001',true);

select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000003',true);
do $$
declare
 o uuid:=current_setting('test.market_org')::uuid;
 a uuid:=current_setting('test.market_asset')::uuid;
 field text;
begin
 foreach field in array array['Internal Exact Patent Name','Confidential Company A','Hidden Rights Holder','Hidden Inventor','INT-PUB-333','https://example.invalid','KR 1 2 3 4 5 6 7'] loop
  begin
   perform public.marketplace_save_draft(o,a,0,'food','license','Shelf life improvement','General use in chilled packaged foods. '||field);
   raise exception 'identifying data allowed: %',field;
  exception when invalid_parameter_value then null; end;
 end loop;
 perform public.marketplace_save_draft(o,a,0,'food','license','Shelf life improvement','General use in chilled packaged foods.');
 if not exists(select from public.marketplace_listing_for_asset(o,a) where stage='draft' and revision=1 and not can_approve) then raise exception 'draft missing'; end if;
 if exists(select from public.marketplace_catalog()) then raise exception 'draft leaked'; end if;
 begin perform public.marketplace_change_stage(o,a,1,'publish',true); raise exception 'IP manager published'; exception when insufficient_privilege then null; end;
 begin perform public.marketplace_save_draft(o,a,0,'food','license','Stale edit','This version should not overwrite the draft.'); raise exception 'stale update accepted'; exception when serialization_failure then null; end;
end $$;

select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000001',true);
do $$ declare o uuid:=current_setting('test.market_org')::uuid; a uuid:=current_setting('test.market_asset')::uuid; u uuid:=current_setting('test.market_unpublished')::uuid;
begin
 perform public.marketplace_save_draft(o,u,0,'food','license','Another solution','Useful for general packaged food production.');
 begin perform public.marketplace_change_stage(o,u,1,'publish',true); raise exception 'unpublished application listed'; exception when invalid_parameter_value then null; end;
 begin perform public.marketplace_change_stage(o,a,1,'publish',false); raise exception 'missing approval accepted'; exception when invalid_parameter_value then null; end;
 perform public.marketplace_change_stage(o,a,1,'publish',true);
 if not exists(select from public.marketplace_listing_for_asset(o,a) where stage='published' and revision=2) then raise exception 'publish missing'; end if;
 begin perform public.marketplace_save_draft(o,a,2,'food','license','Changed content','This edit must be re-approved before publication.'); raise exception 'published draft modified'; exception when serialization_failure then null; end;
end $$;

select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000002',true);
do $$ declare o uuid:=current_setting('test.market_org')::uuid; a uuid:=current_setting('test.market_asset')::uuid; row_json jsonb;
begin
 select to_jsonb(l) into strict row_json from public.marketplace_catalog() l;
 if row_json->>'headline'<>'Shelf life improvement' or row_json->>'rights_status'<>'granted' or
    row_json- array['listing_id','category','mode','headline','summary','rights_status'] <> '{}'::jsonb
    or row_json->>'listing_id'=a::text then raise exception 'unexpected catalog payload'; end if;
 if (select count(*) from public.marketplace_catalog_filtered(0,'food','license','granted'))<>1
   or exists(select from public.marketplace_catalog_filtered(0,'materials',null,null))
   or exists(select from public.marketplace_catalog_filtered(0,null,'assignment',null))
 then raise exception 'catalog filters yielded wrong rows'; end if;
 begin perform public.marketplace_catalog_filtered(0,'invalid',null,null); raise exception 'invalid filter accepted'; exception when invalid_parameter_value then null; end;
 if exists(select from public.patent_assets where id=a) then raise exception 'internal asset exposed to other tenant'; end if;
 begin perform * from private.marketplace_listings; raise exception 'private listing table exposed'; exception when insufficient_privilege then null; end;
 begin perform public.marketplace_listing_for_asset(o,a); raise exception 'other tenant draft visible'; exception when insufficient_privilege then null; end;
 begin perform public.marketplace_save_draft('93100000-0000-4000-8000-000000000002',a,0,'food','license','Other asset','General use in chilled packaged foods.'); raise exception 'cross-tenant listing accepted'; exception when no_data_found then null; end;
 begin perform public.marketplace_change_stage(o,a,2,'withdraw',true); raise exception 'other tenant changed listing'; exception when insufficient_privilege then null; end;
 perform set_config('test.market_old_public',row_json->>'listing_id',true);
end $$;

select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000004',true);
do $$ begin
 begin perform public.marketplace_listing_for_asset(current_setting('test.market_org')::uuid,current_setting('test.market_asset')::uuid); raise exception 'viewer accessed draft management'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000005',true);
do $$ begin
 begin perform public.marketplace_catalog(); raise exception 'inactive member accessed catalog'; exception when insufficient_privilege then null; end;
 begin perform public.marketplace_catalog_filtered(0,'food',null,null); raise exception 'inactive member accessed filters'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000006',true);
do $$ begin
 begin perform public.marketplace_catalog(); raise exception 'account without org accessed catalog'; exception when insufficient_privilege then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform public.marketplace_catalog(); raise exception 'anonymous catalog accessible'; exception when insufficient_privilege then null; end;
 begin perform public.marketplace_catalog_filtered(0,'food',null,null); raise exception 'anonymous filtered catalog accessible'; exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000001',true);
do $$ declare o uuid:=current_setting('test.market_org')::uuid; a uuid:=current_setting('test.market_asset')::uuid; p uuid:=current_setting('test.market_pending')::uuid;
begin
 perform public.marketplace_change_stage(o,a,2,'withdraw',null);
 if exists(select from public.marketplace_catalog()) then raise exception 'withdrawn listing visible'; end if;
 perform public.marketplace_save_draft(o,a,3,'food','license','Shelf life method','General use in chilled packaged products.');
 perform public.marketplace_change_stage(o,a,4,'publish',true);
 if exists(select from public.marketplace_catalog() where listing_id::text=current_setting('test.market_old_public')) then raise exception 'republishing reused public ID'; end if;
 update public.patent_assets set legal_status='expired' where id=a;
 if exists(select from public.marketplace_catalog()) then raise exception 'expired listing visible'; end if;
 update public.patent_assets set legal_status='granted' where id=a;
 if exists(select from public.marketplace_catalog()) then raise exception 'listing silently re-published'; end if;
 if not exists(select from public.audit_logs where organization_id=o and action='marketplace.listing.auto_withdrawn') then raise exception 'automatic withdrawal missing audit'; end if;
 perform public.marketplace_save_draft(o,p,0,'food','assignment','Food storage technology','Potential industrial food storage application.');
 perform public.marketplace_change_stage(o,p,1,'publish',true);
 if not exists(select from public.marketplace_catalog() where rights_status='pending') then raise exception 'published application missing'; end if;
end $$;

reset role;
delete from public.patent_assets where id=current_setting('test.market_pending')::uuid;
set local role authenticated;
do $$ begin
 if exists(select from public.marketplace_catalog()) then raise exception 'deleted asset still appears in catalog'; end if;
end $$;
-- A match older than an entire unfiltered page must still appear on filtered page 1.
reset role;
with seeds as (
 insert into public.patent_assets(organization_id,title,jurisdiction,legal_status,publication_number)
 select current_setting('test.market_org')::uuid, 'Seed Internal '||i, 'KR', 'granted','SEED-'||i from generate_series(1,28) i
 returning id,organization_id,publication_number
)
insert into private.marketplace_listings(organization_id,asset_id,stage,category,mode,headline,summary,approved_at,approved_status)
select organization_id,id,'published',case when publication_number='SEED-28' then 'materials' else 'software' end,
 'either','Anonymous process comparison','Suitable for general scale-up testing.',
 case when publication_number='SEED-28' then now()-interval '1 day' else now() end, 'granted'
from seeds;
set local role authenticated;
select set_config('request.jwt.claim.sub','93000000-0000-4000-8000-000000000002',true);
do $$ begin
 if exists(select from public.marketplace_catalog_filtered(0,null,null,null) where category='materials') then raise exception 'bad pagination test fixture'; end if;
 if (select count(*) from public.marketplace_catalog_filtered(0,'materials','assignment','granted'))<>1
    or (select count(*) from public.marketplace_catalog_filtered(0,'materials','license','granted'))<>1
    or exists(select from public.marketplace_catalog_filtered(0,'materials',null,'pending'))
 then raise exception 'filters did not precede pagination or either mode mismatched'; end if;
end $$;
rollback;

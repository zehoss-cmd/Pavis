begin;
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,created_at,updated_at) values
 ('b6100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','recycle-workspace-admin@example.invalid','',now(),now()),
 ('b6100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','recycle-workspace-other@example.invalid','',now(),now()),
 ('b6100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','recycle-workspace-viewer@example.invalid','',now(),now()),
 ('b6100000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','recycle-workspace-manager@example.invalid','',now(),now());
insert into public.organizations(id,name) values ('b6200000-0000-4000-8000-000000000001','Recycle workspace A'),('b6200000-0000-4000-8000-000000000002','Recycle workspace B');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('b6200000-0000-4000-8000-000000000001','b6100000-0000-4000-8000-000000000001','admin','active'),
 ('b6200000-0000-4000-8000-000000000002','b6100000-0000-4000-8000-000000000002','admin','active'),
 ('b6200000-0000-4000-8000-000000000001','b6100000-0000-4000-8000-000000000003','viewer','active'),
 ('b6200000-0000-4000-8000-000000000001','b6100000-0000-4000-8000-000000000004','ip_manager','active');
insert into private.registry_recycle_bin(organization_id,kind,record_id,snapshot,deleted_by,deleted_at)
select 'b6200000-0000-4000-8000-000000000001','product',gen_random_uuid(),jsonb_build_object('name','newer row '||i,'secret','not projected'),
 'b6100000-0000-4000-8000-000000000001',now()-interval '1 day' from generate_series(1,210) i;
insert into private.registry_recycle_bin(id,organization_id,kind,record_id,snapshot,deleted_by,deleted_at) values
 ('b6300000-0000-4000-8000-000000000001','b6200000-0000-4000-8000-000000000001','asset','b6400000-0000-4000-8000-000000000001',
  '{"title":"Older 100% patent","jurisdiction":"KR","application_number":"QA-487","family_id":"b6400000-0000-4000-8000-000000000002","note":"foreign confidential"}',
  'b6100000-0000-4000-8000-000000000001',now()-interval '29 days'),
 ('b6300000-0000-4000-8000-000000000002','b6200000-0000-4000-8000-000000000001','family','b6400000-0000-4000-8000-000000000002',
  '{"name":"Required patent family"}','b6100000-0000-4000-8000-000000000001',now()-interval '28 days'),
 ('b6300000-0000-4000-8000-000000000003','b6200000-0000-4000-8000-000000000002','asset','b6400000-0000-4000-8000-000000000003',
  '{"title":"Other tenant","jurisdiction":"KR","application_number":"OTHER47"}','b6100000-0000-4000-8000-000000000002',now()-interval '29 days'),
 ('b6300000-0000-4000-8000-000000000004','b6200000-0000-4000-8000-000000000001','asset','b6400000-0000-4000-8000-000000000004',
  '{"title":"Expired patent","jurisdiction":"KR","application_number":"EXPIRED"}','b6100000-0000-4000-8000-000000000001',now()-interval '31 days');
set local role authenticated;
select set_config('request.jwt.claim.sub','b6100000-0000-4000-8000-000000000004',true);
insert into public.patent_assets(organization_id,title,jurisdiction,application_number)
 values ('b6200000-0000-4000-8000-000000000001','Live conflict','KR','qa -487');
do $$
declare org uuid:='b6200000-0000-4000-8000-000000000001'; own uuid:='b6300000-0000-4000-8000-000000000001';
 foreign_id uuid:='b6300000-0000-4000-8000-000000000003'; expired_id uuid:='b6300000-0000-4000-8000-000000000004';
 a jsonb; b jsonb; row jsonb; kst_day date:=(now() at time zone 'Asia/Seoul')::date - 29;
begin
 a:=public.registry_recycle_workspace(org,null,null,null,null,false,false,6);
 if a->>'total'<>'212' or a->>'urgentCount'<>'2' or jsonb_array_length(a->'rows')<>12 or a->>'page'<>'6' then
  raise exception 'workspace must count and browse all unexpired own rows';
 end if;
 a:=public.registry_recycle_workspace(org,null,'100%',kst_day,kst_day,true,true,1);
 if a->>'total'<>'1' or a->>'urgentCount'<>'2' or a->'rows'->0->>'application_number'<>'QA-487' then
  raise exception 'literal substring or KST/deadline filter failed';
 end if;
 a:=public.registry_recycle_workspace(org,'asset','000000000001',null,null,false,false,1);
 if a->>'total'<>'1' or a->'rows'->0->>'id'<>own::text then raise exception 'management identifier search failed'; end if;
 b:=public.registry_recycle_preview(org,array[own,foreign_id,expired_id]);
 row:=b->0;
 if jsonb_array_length(b)<>1 or row->>'duplicate_application'<>'true' or row->>'dependency_kind'<>'family'
    or row->>'dependency_archive_id'<>'b6300000-0000-4000-8000-000000000002'
    or row ? 'snapshot' or row ? 'note' or row ? 'deleted_by' then raise exception 'preview leaked metadata or missed conflicts and dependencies'; end if;
 if (public.registry_recycle_workspace(org,null,'OTHER47',null,null,false,false,1)->>'total')<>'0' then
  raise exception 'foreign record visible in search';
 end if;
end;
$$;
select set_config('request.jwt.claim.sub','b6100000-0000-4000-8000-000000000003',true);
do $$
begin
 begin
  perform public.registry_recycle_workspace('b6200000-0000-4000-8000-000000000001',null,null,null,null,false,false,1);
  raise exception 'viewer listed workspace';
 exception when insufficient_privilege then null; end;
 begin
  perform public.registry_recycle_preview('b6200000-0000-4000-8000-000000000001',array['b6300000-0000-4000-8000-000000000001'::uuid]);
  raise exception 'viewer previewed recovery';
 exception when insufficient_privilege then null; end;
end;
$$;
select set_config('request.jwt.claim.sub','b6100000-0000-4000-8000-000000000002',true);
do $$ begin
 begin
  perform public.registry_recycle_preview('b6200000-0000-4000-8000-000000000001',array['b6300000-0000-4000-8000-000000000001'::uuid]);
  raise exception 'foreign admin previewed own visible snapshot';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$
begin
 if has_function_privilege('anon','public.registry_recycle_workspace(uuid,text,text,date,date,boolean,boolean,integer)','EXECUTE')
  or has_function_privilege('anon','public.registry_recycle_preview(uuid,uuid[])','EXECUTE')
  or has_table_privilege('authenticated','private.registry_recycle_bin','SELECT') then raise exception 'unexpected recycle bin grant'; end if;
end;
$$;
rollback;

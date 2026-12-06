begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('ac100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-workbench-admin@example.invalid'),
 ('ac100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-workbench-editor@example.invalid'),
 ('ac100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','family-workbench-revoked@example.invalid');
insert into public.organizations(id,name) values
 ('ac200000-0000-4000-8000-000000000001','Family Workbench'),('ac200000-0000-4000-8000-000000000002','Other tenant');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('ac200000-0000-4000-8000-000000000001','ac100000-0000-4000-8000-000000000001','admin','active'),
 ('ac200000-0000-4000-8000-000000000001','ac100000-0000-4000-8000-000000000002','ip_manager','active'),
 ('ac200000-0000-4000-8000-000000000001','ac100000-0000-4000-8000-000000000003','viewer','inactive'),
 ('ac200000-0000-4000-8000-000000000002','ac100000-0000-4000-8000-000000000001','admin','active');
select set_config('test.forg','ac200000-0000-4000-8000-000000000001',true);
select set_config('test.fother','ac200000-0000-4000-8000-000000000002',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','ac100000-0000-4000-8000-000000000001',true);
insert into public.patent_families(organization_id,name) values(current_setting('test.forg')::uuid,'Family % Main') returning set_config('test.fmain',id::text,true);
insert into public.patent_families(organization_id,name) values(current_setting('test.forg')::uuid,'Family Broad') returning set_config('test.fbroad',id::text,true);
insert into public.patent_families(organization_id,name) values(current_setting('test.forg')::uuid,'Family Single') returning set_config('test.fsingle',id::text,true);
insert into public.patent_families(organization_id,name) values(current_setting('test.fother')::uuid,'Family Hidden') returning set_config('test.fhidden',id::text,true);
insert into public.patent_families(organization_id,name) select current_setting('test.forg')::uuid,'Family Other '||n from generate_series(1,9) n;
insert into public.patent_assets(organization_id,family_id,title,jurisdiction) values
 (current_setting('test.forg')::uuid,current_setting('test.fmain')::uuid,'Main 1','KR'),
 (current_setting('test.forg')::uuid,current_setting('test.fmain')::uuid,'Main 2','KR'),
 (current_setting('test.forg')::uuid,current_setting('test.fmain')::uuid,'Main 3','KR'),
 (current_setting('test.forg')::uuid,current_setting('test.fbroad')::uuid,'Broad 1','KR'),
 (current_setting('test.forg')::uuid,current_setting('test.fbroad')::uuid,'Broad 2','WO');
update public.patent_families set name='Family Single Admin' where id=current_setting('test.fsingle')::uuid;
select set_config('request.jwt.claim.sub','ac100000-0000-4000-8000-000000000002',true);
update public.patent_families set name='Family Broad Editor' where id=current_setting('test.fbroad')::uuid;
do $$
declare org uuid:=current_setting('test.forg')::uuid; x jsonb;
begin
 x:=public.family_workspace_list(org,'Family','linked',1,10,false);
 if (x->>'count')::int<>12 or jsonb_array_length(x->'rows')<>10
    or x#>>'{rows,0,id}'<>current_setting('test.fmain') or x#>>'{rows,0,linked_count}'<>'3' then raise exception 'linked order or count: %',x; end if;
 x:=public.family_workspace_list(org,'Family','jurisdictions',1,10,false);
 if x#>>'{rows,0,id}'<>current_setting('test.fbroad') or x#>>'{rows,0,jurisdiction_count}'<>'2' then raise exception 'jurisdiction order: %',x;end if;
 x:=public.family_workspace_list(org,'Family','name',1,10,false,current_setting('test.fsingle')::uuid);
 if x->>'anchor_found'<>'true' or x->>'page'<>'2' or not exists(select 1 from jsonb_array_elements(x->'rows') r where r->>'id'=current_setting('test.fsingle')) then
  raise exception 'anchor did not relocate: %',x; end if;
 x:=public.family_workspace_list(org,'Family','my_updated',10,10,true);
 if x->>'count'<>'1' or x->>'page'<>'1' or x#>>'{rows,0,id}'<>current_setting('test.fbroad')
   or x#>>'{rows,0,my_edited_at}' is null then raise exception 'actor isolated edits: %',x;end if;
 x:=public.family_workspace_list(org,'%', 'name',1,25,false);
 if x->>'count'<>'1' or x#>>'{rows,0,id}'<>current_setting('test.fmain') then raise exception 'literal search escaped incorrectly: %',x;end if;
 if exists(select 1 from public.audit_logs) then raise exception 'family editor acquired raw audit access'; end if;
 if exists(select 1 from private.family_my_edits(current_setting('test.fother')::uuid)) then raise exception 'family edit leak'; end if;
 x:=public.family_workspace_list(current_setting('test.fother')::uuid,'','linked',1,25,false,current_setting('test.fhidden')::uuid);
 if x->>'count'<>'0' or x->>'anchor_found'<>'false' then raise exception 'other tenant leaked: %',x;end if;
end $$;
reset role;
insert into public.audit_logs(organization_id,actor_user_id,action,target_id,occurred_at) values
 (current_setting('test.forg')::uuid,'ac100000-0000-4000-8000-000000000003','patent.family.updated',current_setting('test.fmain')::uuid,now()),
 (current_setting('test.forg')::uuid,'ac100000-0000-4000-8000-000000000002','patent.family.updated',current_setting('test.fmain')::uuid,now()-interval '31 days');
set local role authenticated;
select set_config('request.jwt.claim.sub','ac100000-0000-4000-8000-000000000002',true);
do $$ begin
 if (select count(*) from private.family_my_edits(current_setting('test.forg')::uuid))<>1 then raise exception 'expired edits included'; end if;
end $$;
select set_config('request.jwt.claim.sub','ac100000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists(select 1 from private.family_my_edits(current_setting('test.forg')::uuid)) then raise exception 'inactive user can see own prior edit';end if;
 if public.family_workspace_list(current_setting('test.forg')::uuid,'','linked',1,10,false)->>'count'<>'0'
 then raise exception 'inactive can see family list';end if;
end $$;
rollback;

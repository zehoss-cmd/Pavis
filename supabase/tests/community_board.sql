begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('cc100000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','board-admin@example.invalid'),
 ('cc100000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','board-author@example.invalid'),
 ('cc100000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','board-reader@example.invalid'),
 ('cc100000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','board-inactive@example.invalid');
insert into public.organizations(id,name) values
 ('cc200000-0000-4000-8000-000000000001','Synthetic Organization A'),
 ('cc200000-0000-4000-8000-000000000002','Synthetic Organization B'),
 ('cc200000-0000-4000-8000-000000000003','Synthetic Organization C');
insert into public.organization_members(organization_id,user_id,role,status) values
 ('cc200000-0000-4000-8000-000000000001','cc100000-0000-4000-8000-000000000001','admin','active'),
 ('cc200000-0000-4000-8000-000000000001','cc100000-0000-4000-8000-000000000002','viewer','active'),
 ('cc200000-0000-4000-8000-000000000002','cc100000-0000-4000-8000-000000000003','admin','active'),
 ('cc200000-0000-4000-8000-000000000001','cc100000-0000-4000-8000-000000000004','admin','inactive'),
 ('cc200000-0000-4000-8000-000000000003','cc100000-0000-4000-8000-000000000001','admin','active');
select set_config('test.board_a','cc200000-0000-4000-8000-000000000001',true);
select set_config('test.board_b','cc200000-0000-4000-8000-000000000002',true);
select set_config('test.board_c','cc200000-0000-4000-8000-000000000003',true);
set local role anon;
do $$ begin
 begin perform public.community_feed(current_setting('test.board_a')::uuid); raise exception 'anon can read feed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000002',true);
do $$ declare a uuid:=current_setting('test.board_a')::uuid; begin
 if not exists(select 1 from public.community_settings(a) where not can_manage and not allow_company_name) then
  raise exception 'new organization not configured private';
 end if;
 begin perform public.community_set_company_name(a,true); raise exception 'viewer changed policy'; exception when insufficient_privilege then null; end;
 begin perform public.community_create_post(a,'Synthetic title','Synthetic body',true); raise exception 'disabled policy allowed disclosure'; exception when insufficient_privilege then null; end;
 begin perform public.community_create_post(a,'Synthetic title',E'\t\n'); raise exception 'blank body accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.community_create_post(a,repeat('A',121),'Synthetic body'); raise exception 'oversized title accepted'; exception when invalid_parameter_value then null; end;
 perform set_config('test.board_hidden',public.community_create_post(a,'Thread without label','Synthetic body')::text,true);
end $$;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000001',true);
select public.community_set_company_name(current_setting('test.board_a')::uuid,true);
select public.community_set_company_name(current_setting('test.board_c')::uuid,true);
select set_config('test.board_removed_org_post',public.community_create_post(current_setting('test.board_c')::uuid,'Deleted source','Synthetic body',true)::text,true);
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000002',true);
select set_config('test.board_visible',public.community_create_post(current_setting('test.board_a')::uuid,'Opt-in label','Synthetic body',true)::text,true);
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000003',true);
do $$ declare a uuid:=current_setting('test.board_a')::uuid; b uuid:=current_setting('test.board_b')::uuid;
 visible uuid:=current_setting('test.board_visible')::uuid; hidden uuid:=current_setting('test.board_hidden')::uuid; projected jsonb;
begin
 begin perform public.community_feed(a); raise exception 'cross-org actor used tenant context'; exception when insufficient_privilege then null; end;
 begin perform public.community_set_company_name(a,true); raise exception 'other organization admin changed disclosure'; exception when insufficient_privilege then null; end;
 begin perform 1 from private.community_posts; raise exception 'raw post metadata accessible'; exception when insufficient_privilege then null; end;
 begin perform 1 from private.community_settings; raise exception 'raw settings accessible'; exception when insufficient_privilege then null; end;
 begin perform 1 from private.community_comments; raise exception 'raw comments accessible'; exception when insufficient_privilege then null; end;
 if (select count(*) from public.community_feed(b,1,0))<>1 or (select count(*) from public.community_feed(b,1,1))<>1 then
  raise exception 'feed pagination not applied';
 end if;
 select to_jsonb(x) into projected from public.community_post(b,visible) x;
 if projected is null or (select count(*) from jsonb_object_keys(projected))<>7
    or projected->>'company_name' is distinct from 'Synthetic Organization A'
    or projected->>'can_remove' is distinct from 'false'
    or projected ?| array['author_id','organization_id','email','approved_company_name','disclosure_generation'] then
  raise exception 'post projection exposes private metadata or lacks opt-in label';
 end if;
 if not exists(select 1 from public.community_post(b,hidden) where company_name is null) then raise exception 'default opt-out not preserved'; end if;
 if public.community_remove_post(b,visible) then raise exception 'cross-org admin removed a post'; end if;
 perform set_config('test.board_comment',public.community_create_comment(b,visible,'Synthetic reply')::text,true);
 select to_jsonb(x) into projected from public.community_comments(b,visible) x;
 if projected is null or (select count(*) from jsonb_object_keys(projected))<>4
    or projected->>'can_remove' is distinct from 'true'
    or projected ?| array['author_id','organization_id','email','company_name'] then
  raise exception 'comment projection exposes private metadata';
 end if;
 if not exists(select 1 from public.community_post(b,visible) where comment_count=1) then raise exception 'comment count not linked'; end if;
end $$;
reset role;
update public.organizations set name='Changed Organization A' where id=current_setting('test.board_a')::uuid;
set local role authenticated;
do $$ begin
 if not exists(select 1 from public.community_post(current_setting('test.board_b')::uuid,current_setting('test.board_visible')::uuid) where company_name is null) then
  raise exception 'renamed company disclosed without fresh consent';
 end if;
end $$;
reset role;
update public.organizations set name='Synthetic Organization A' where id=current_setting('test.board_a')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000004',true);
do $$ begin
 begin perform public.community_feed(current_setting('test.board_a')::uuid); raise exception 'inactive member read board'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"is_anonymous":true}',true);
do $$ begin
 begin perform public.community_feed(current_setting('test.board_a')::uuid); raise exception 'anonymous sign-in read board'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{}',true);
do $$ declare a uuid:=current_setting('test.board_a')::uuid; visible uuid:=current_setting('test.board_visible')::uuid; begin
 if public.community_remove_comment(a,current_setting('test.board_comment')::uuid) then raise exception 'post org admin removed another actor comment'; end if;
 perform public.community_set_company_name(a,false);
 if not exists(select 1 from public.community_post(a,visible) where company_name is null) then raise exception 'off did not hide old label'; end if;
 perform public.community_set_company_name(a,true);
 if not exists(select 1 from public.community_post(a,visible) where company_name is null) then raise exception 'off/on restored stale consent'; end if;
 perform public.delete_empty_organization(current_setting('test.board_c')::uuid);
end $$;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000003',true);
do $$ declare b uuid:=current_setting('test.board_b')::uuid; visible uuid:=current_setting('test.board_visible')::uuid; begin
 if exists(select 1 from public.community_post(b,current_setting('test.board_removed_org_post')::uuid)) then raise exception 'removed organization post was retained in feed'; end if;
 if not public.community_remove_comment(b,current_setting('test.board_comment')::uuid) then raise exception 'comment author could not remove'; end if;
 if not exists(select 1 from public.community_post(b,visible) where comment_count=0) then raise exception 'deleted comment counted'; end if;
end $$;
select set_config('request.jwt.claim.sub','cc100000-0000-4000-8000-000000000002',true);
do $$ declare a uuid:=current_setting('test.board_a')::uuid; visible uuid:=current_setting('test.board_visible')::uuid; p uuid; begin
 p:=public.community_create_post(a,'Fresh opt-in','Synthetic body',true);
 if not exists(select 1 from public.community_post(a,p) where company_name='Synthetic Organization A' and can_remove) then raise exception 'fresh consent lost'; end if;
 if not public.community_remove_post(a,visible) then raise exception 'post author could not remove'; end if;
 if exists(select 1 from public.community_post(a,visible)) then raise exception 'deleted post retained'; end if;
end $$;
rollback;

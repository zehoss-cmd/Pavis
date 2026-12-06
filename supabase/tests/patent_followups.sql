begin;
insert into auth.users(id,instance_id,aud,role,email,encrypted_password,created_at,updated_at)
select ('95000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'00000000-0000-0000-0000-000000000000',
 'authenticated','authenticated','followup-'||i||'@example.invalid','',now(),now()
from generate_series(1,3) i;
insert into public.organizations(id,name) values
('95100000-0000-4000-8000-000000000001','Follow-up Org A'),
('95100000-0000-4000-8000-000000000002','Follow-up Org B');
insert into public.organization_members(organization_id,user_id,role,status) values
('95100000-0000-4000-8000-000000000001','95000000-0000-4000-8000-000000000001','admin','active'),
('95100000-0000-4000-8000-000000000001','95000000-0000-4000-8000-000000000002','viewer','active'),
('95100000-0000-4000-8000-000000000002','95000000-0000-4000-8000-000000000003','admin','active');
set local role authenticated;
select set_config('request.jwt.claim.sub','95000000-0000-4000-8000-000000000001',true);
select set_config('test.follow_org','95100000-0000-4000-8000-000000000001',true);
insert into public.patent_assets(organization_id,title,jurisdiction,legal_status)
values(current_setting('test.follow_org')::uuid,'Follow-up asset example','KR','pending')
returning set_config('test.follow_asset',id::text,true);
insert into public.patent_followups(organization_id,asset_id,title,kind,due_date)
values(current_setting('test.follow_org')::uuid,current_setting('test.follow_asset')::uuid,'Review status','verification','2027-01-03')
returning set_config('test.follow_task',id::text,true), set_config('test.follow_revision',updated_at::text,true);
do $$ declare t uuid:=current_setting('test.follow_task')::uuid; begin
 update public.patent_followups set status='done' where id=t;
 if not exists(select 1 from public.patent_followups where id=t and status='done' and updated_at>current_setting('test.follow_revision')::timestamptz) then raise exception 'completion or revision missing'; end if;
 update public.patent_followups set status='open' where id=t;
 if (select count(*) from public.audit_logs where target_id=t and action in ('patent.followup.created','patent.followup.completed','patent.followup.reopened'))<>3 then raise exception 'task audit missing'; end if;
 begin delete from public.patent_assets where id=current_setting('test.follow_asset')::uuid;
  raise exception 'patent removed despite follow-up'; exception when foreign_key_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','95000000-0000-4000-8000-000000000002',true);
do $$ begin
 if (select count(*) from public.patent_followups)<>1 then raise exception 'active viewer cannot read task'; end if;
 update public.patent_followups set status='done';
 if found then raise exception 'viewer edited task'; end if;
 delete from public.patent_followups;
 if found then raise exception 'viewer removed task'; end if;
 begin insert into public.patent_followups(organization_id,asset_id,title,kind,due_date)
 values(current_setting('test.follow_org')::uuid,current_setting('test.follow_asset')::uuid,'Not allowed','verification','2027-01-01');
 raise exception 'viewer inserted task'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','95000000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists(select from public.patent_followups) then raise exception 'cross-org tasks leaked'; end if;
 update public.patent_followups set status='done';
 if found then raise exception 'cross-org tasks changed'; end if;
 begin insert into public.patent_followups(organization_id,asset_id,title,kind,due_date)
 values('95100000-0000-4000-8000-000000000002',current_setting('test.follow_asset')::uuid,'Not allowed','verification','2027-01-01');
 raise exception 'cross-org asset attached'; exception when foreign_key_violation then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform * from public.patent_followups; raise exception 'anon read'; exception when insufficient_privilege then null; end;
end $$;
rollback;

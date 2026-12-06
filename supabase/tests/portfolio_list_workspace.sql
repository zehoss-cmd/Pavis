begin;
insert into auth.users(id,instance_id,aud,role,email) values
 ('b5110000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','portfolio-owner@example.invalid'),
 ('b5110000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','portfolio-other@example.invalid');
insert into public.organizations(id,name) values
 ('b5120000-0000-4000-8000-000000000001','Portfolio Workspace A'),
 ('b5120000-0000-4000-8000-000000000002','Portfolio Workspace B');
insert into public.organization_members(organization_id,user_id,role) values
 ('b5120000-0000-4000-8000-000000000001','b5110000-0000-4000-8000-000000000001','admin'),
 ('b5120000-0000-4000-8000-000000000002','b5110000-0000-4000-8000-000000000002','admin');
set local role authenticated;
select set_config('request.jwt.claim.sub','b5110000-0000-4000-8000-000000000002',true);
insert into public.patent_portfolios(organization_id,name,description)
 values('b5120000-0000-4000-8000-000000000002','Foreign 100%','Other org');
select set_config('request.jwt.claim.sub','b5110000-0000-4000-8000-000000000001',true);
do $$
declare org uuid:='b5120000-0000-4000-8000-000000000001'; otherorg uuid:='b5120000-0000-4000-8000-000000000002';
 a uuid; b uuid; patent uuid; payload jsonb;
begin
 insert into public.patent_portfolios(organization_id,name,description) values(org,'A 100%','business') returning id into a;
 insert into public.patent_portfolios(organization_id,name,description) values(org,'Z portfolio','100% description') returning id into b;
 insert into public.patent_portfolios(organization_id,name,description) values(org,'Not matching 100X','100X description');
 insert into public.patent_portfolios(organization_id,name) select org,'B portfolio '||i from generate_series(1,8) i;
 insert into public.patent_assets(organization_id,title,jurisdiction) values(org,'Linked Patent','KR') returning id into patent;
 insert into public.patent_portfolio_assets(organization_id,portfolio_id,asset_id) values(org,b,patent);
 payload:=public.portfolio_workspace_list(org,'100%','all','name',1,10,null);
 if (payload->>'count')::int<>2 or (payload#>>'{rows,0,id}')::uuid<>a then raise exception 'combined literal search failed: %', payload; end if;
 payload:=public.portfolio_workspace_list(org,'100%','description','name',1,10,null);
 if (payload->>'count')::int<>1 or (payload#>>'{rows,0,id}')::uuid<>b then raise exception 'description-only search failed'; end if;
 payload:=public.portfolio_workspace_list(org,'','all','linked',1,10,null);
 if (payload#>>'{rows,0,id}')::uuid<>b or (payload#>>'{rows,0,linked_count}')::int<>1 then raise exception 'linked count sort failed'; end if;
 payload:=public.portfolio_workspace_list(org,'','all','name',1,10,b);
 if payload->>'page'<>'2' or payload->>'anchor_found'<>'true' or (payload#>>'{rows,0,id}')::uuid<>b then raise exception 'anchor relocation failed'; end if;
 payload:=public.portfolio_workspace_list(org,'','all','name',1,50,b);
 if payload->>'page'<>'1' or jsonb_array_length(payload->'rows')<>11 then raise exception 'size selection failed'; end if;
 payload:=public.portfolio_workspace_list(otherorg,'100%','all','linked',1,25,null);
 if payload->>'count'<>'0' or jsonb_array_length(payload->'rows')<>0 then raise exception 'foreign tenant scope leak'; end if;
end $$;
rollback;

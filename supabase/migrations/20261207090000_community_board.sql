-- Cross-organization plain-text discussion. Neither posts nor attribution metadata is directly readable.
create table private.community_settings (
 organization_id uuid primary key references public.organizations(id) on delete cascade,
 allow_company_name boolean not null default false,
 disclosure_generation uuid not null default gen_random_uuid()
);
create table private.community_posts (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 title text not null check (char_length(title) between 1 and 120 and title ~ '[^[:space:]]'),
 body text not null check (char_length(body) between 1 and 5000 and body ~ '[^[:space:]]'),
 disclosure_generation uuid,
 approved_company_name text,
 created_at timestamptz not null default statement_timestamp(),
 check ((disclosure_generation is null) = (approved_company_name is null))
);
create index community_posts_feed_idx on private.community_posts(created_at desc,id desc);
create index community_posts_org_idx on private.community_posts(organization_id);
create index community_posts_author_idx on private.community_posts(author_id);
create table private.community_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references private.community_posts(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 2000 and body ~ '[^[:space:]]'),
 created_at timestamptz not null default statement_timestamp()
);
create index community_comments_thread_idx on private.community_comments(post_id,created_at desc,id desc);
create index community_comments_org_idx on private.community_comments(organization_id);
create index community_comments_author_idx on private.community_comments(author_id);
alter table private.community_settings enable row level security;
alter table private.community_posts enable row level security;
alter table private.community_comments enable row level security;
revoke all on private.community_settings, private.community_posts, private.community_comments from public, anon, authenticated;

-- Every exposed RPC invokes this gate; no authorization via user-editable JWT metadata.
create function private.community_actor(p_org uuid,p_lock boolean default false) returns text
language plpgsql set search_path='' as $$
declare r text;
begin
 if auth.uid() is null or (auth.jwt()->>'is_anonymous')='true'
    or not exists(select 1 from auth.users where id=auth.uid() and is_anonymous is not true) then
  raise exception 'active organization membership required' using errcode='42501';
 end if;
 if p_lock then
  -- Follow organization deletion lock order before holding membership / settings locks.
  perform 1 from public.organizations where id=p_org for key share;
  if not found then raise exception 'active organization membership required' using errcode='42501'; end if;
  select role into r from public.organization_members
   where organization_id=p_org and user_id=auth.uid() and status='active' for share;
 else
  select role into r from public.organization_members
   where organization_id=p_org and user_id=auth.uid() and status='active';
 end if;
 if r is null then raise exception 'active organization membership required' using errcode='42501'; end if;
 return r;
end $$;
revoke all on function private.community_actor(uuid,boolean) from public,anon,authenticated;

create function private.community_settings(p_organization_id uuid)
returns table(can_manage boolean,allow_company_name boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 return query select private.community_actor(p_organization_id)='admin',
  coalesce((select s.allow_company_name from private.community_settings s
            where s.organization_id=p_organization_id),false);
end $$;

create function private.community_set_company_name(p_organization_id uuid,p_allow boolean)
returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if private.community_actor(p_organization_id,true)<>'admin' then
  raise exception 'organization administrator required' using errcode='42501';
 end if;
 if p_allow is null then raise exception 'setting required' using errcode='22023'; end if;
 -- Updates serialize on the settings row. A true-to-false transition permanently
 -- invalidates older tokens, including ones captured by an overlapping post.
 insert into private.community_settings as s(organization_id,allow_company_name)
 values(p_organization_id,p_allow)
 on conflict(organization_id) do update set allow_company_name=excluded.allow_company_name,
  disclosure_generation=case when s.allow_company_name and not excluded.allow_company_name
   then gen_random_uuid() else s.disclosure_generation end;
 return p_allow;
end $$;

-- Internal only; projection contains no actor, organization, membership or asset IDs.
-- As names are mutable, require the current name to equal the exact label the author opted to show.
create function private.community_post_rows(p_org uuid,p_post uuid,p_limit integer,p_offset integer)
returns table(id uuid,title text,body text,created_at timestamptz,company_name text,can_remove boolean,comment_count integer)
language sql stable set search_path='' as $$
 select p.id,p.title,p.body,p.created_at,
  case when s.allow_company_name and s.disclosure_generation=p.disclosure_generation
    then o.name end,
  (p.author_id=auth.uid() and p.organization_id=p_org),
  (select count(*)::integer from private.community_comments c where c.post_id=p.id)
 from (
  select q.* from private.community_posts q
  where p_post is null or q.id=p_post
  order by q.created_at desc,q.id desc
  limit least(greatest(coalesce(p_limit,30),1),100) offset greatest(coalesce(p_offset,0),0)
 ) p
 left join private.community_settings s on s.organization_id=p.organization_id
 left join public.organizations o on o.id=p.organization_id and o.name=p.approved_company_name
 order by p.created_at desc,p.id desc
$$;
revoke all on function private.community_post_rows(uuid,uuid,integer,integer) from public,anon,authenticated;

create function private.community_feed(p_organization_id uuid,p_limit integer,p_offset integer)
returns table(id uuid,title text,body text,created_at timestamptz,company_name text,can_remove boolean,comment_count integer)
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.community_actor(p_organization_id);
 return query select * from private.community_post_rows(p_organization_id,null,p_limit,p_offset);
end $$;

create function private.community_post(p_organization_id uuid,p_post_id uuid)
returns table(id uuid,title text,body text,created_at timestamptz,company_name text,can_remove boolean,comment_count integer)
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.community_actor(p_organization_id);
 if p_post_id is not null then
  return query select * from private.community_post_rows(p_organization_id,p_post_id,1,0);
 end if;
end $$;

create function private.community_comments(p_organization_id uuid,p_post_id uuid,p_limit integer,p_offset integer)
returns table(id uuid,body text,created_at timestamptz,can_remove boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.community_actor(p_organization_id);
 return query select c.id,c.body,c.created_at,(c.author_id=auth.uid() and c.organization_id=p_organization_id)
 from private.community_comments c where c.post_id=p_post_id
 order by c.created_at desc,c.id desc
 limit least(greatest(coalesce(p_limit,30),1),100) offset greatest(coalesce(p_offset,0),0);
end $$;

create function private.community_create_post(p_organization_id uuid,p_title text,p_body text,p_show_company boolean)
returns uuid
language plpgsql security definer set search_path='' as $$
declare new_id uuid; generation uuid; company text;
begin
 perform private.community_actor(p_organization_id,true);
 p_title:=btrim(p_title);
 p_body:=btrim(p_body);
 if p_title is null or char_length(p_title) not between 1 and 120 or p_title !~ '[^[:space:]]'
    or p_body is null or char_length(p_body) not between 1 and 5000 or p_body !~ '[^[:space:]]' then
  raise exception 'invalid community title or body' using errcode='22023';
 end if;
 if coalesce(p_show_company,false) then
  select s.disclosure_generation,o.name into generation,company
   from private.community_settings s join public.organizations o on o.id=s.organization_id
   where s.organization_id=p_organization_id and s.allow_company_name for share of s;
  if generation is null then
   raise exception 'company name disclosure disabled' using errcode='42501';
  end if;
 end if;
 insert into private.community_posts(organization_id,author_id,title,body,disclosure_generation,approved_company_name)
 values(p_organization_id,auth.uid(),p_title,p_body,generation,company) returning id into new_id;
 return new_id;
end $$;

create function private.community_create_comment(p_organization_id uuid,p_post_id uuid,p_body text)
returns uuid
language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
 perform private.community_actor(p_organization_id,true);
 p_body:=btrim(p_body);
 if p_body is null or char_length(p_body) not between 1 and 2000 or p_body !~ '[^[:space:]]' then
  raise exception 'invalid community comment' using errcode='22023';
 end if;
 if not exists(select 1 from private.community_posts where id=p_post_id for key share) then
  raise exception 'community post unavailable' using errcode='22023';
 end if;
 insert into private.community_comments(organization_id,author_id,post_id,body)
 values(p_organization_id,auth.uid(),p_post_id,p_body) returning id into new_id;
 return new_id;
end $$;

create function private.community_remove_post(p_organization_id uuid,p_post_id uuid)
returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform private.community_actor(p_organization_id,true);
 delete from private.community_posts where id=p_post_id and organization_id=p_organization_id and author_id=auth.uid();
 return found;
end $$;

create function private.community_remove_comment(p_organization_id uuid,p_comment_id uuid)
returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform private.community_actor(p_organization_id,true);
 delete from private.community_comments where id=p_comment_id and organization_id=p_organization_id and author_id=auth.uid();
 return found;
end $$;

-- Only these invoker wrappers are in the exposed schema. Private functions need
-- EXECUTE for the invoker but separately re-check actor and scope at entry.
create function public.community_settings(p_organization_id uuid) returns table(can_manage boolean,allow_company_name boolean)
language sql stable security invoker set search_path='' as $$
 select * from private.community_settings(p_organization_id);
$$;
revoke all on function private.community_settings(uuid), public.community_settings(uuid) from public,anon,authenticated;
grant execute on function private.community_settings(uuid), public.community_settings(uuid) to authenticated;

create function public.community_set_company_name(p_organization_id uuid,p_allow boolean) returns boolean
language sql security invoker set search_path='' as $$
 select private.community_set_company_name(p_organization_id,p_allow);
$$;
revoke all on function private.community_set_company_name(uuid,boolean), public.community_set_company_name(uuid,boolean) from public,anon,authenticated;
grant execute on function private.community_set_company_name(uuid,boolean), public.community_set_company_name(uuid,boolean) to authenticated;

create function public.community_feed(p_organization_id uuid,p_limit integer default 30,p_offset integer default 0) returns table(id uuid,title text,body text,created_at timestamptz,company_name text,can_remove boolean,comment_count integer)
language sql stable security invoker set search_path='' as $$
 select * from private.community_feed(p_organization_id,p_limit,p_offset);
$$;
revoke all on function private.community_feed(uuid,integer,integer), public.community_feed(uuid,integer,integer) from public,anon,authenticated;
grant execute on function private.community_feed(uuid,integer,integer), public.community_feed(uuid,integer,integer) to authenticated;

create function public.community_post(p_organization_id uuid,p_post_id uuid) returns table(id uuid,title text,body text,created_at timestamptz,company_name text,can_remove boolean,comment_count integer)
language sql stable security invoker set search_path='' as $$
 select * from private.community_post(p_organization_id,p_post_id);
$$;
revoke all on function private.community_post(uuid,uuid), public.community_post(uuid,uuid) from public,anon,authenticated;
grant execute on function private.community_post(uuid,uuid), public.community_post(uuid,uuid) to authenticated;

create function public.community_comments(p_organization_id uuid,p_post_id uuid,p_limit integer default 30,p_offset integer default 0) returns table(id uuid,body text,created_at timestamptz,can_remove boolean)
language sql stable security invoker set search_path='' as $$
 select * from private.community_comments(p_organization_id,p_post_id,p_limit,p_offset);
$$;
revoke all on function private.community_comments(uuid,uuid,integer,integer), public.community_comments(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function private.community_comments(uuid,uuid,integer,integer), public.community_comments(uuid,uuid,integer,integer) to authenticated;

create function public.community_create_post(p_organization_id uuid,p_title text,p_body text,p_show_company boolean default false) returns uuid
language sql security invoker set search_path='' as $$
 select private.community_create_post(p_organization_id,p_title,p_body,p_show_company);
$$;
revoke all on function private.community_create_post(uuid,text,text,boolean), public.community_create_post(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function private.community_create_post(uuid,text,text,boolean), public.community_create_post(uuid,text,text,boolean) to authenticated;

create function public.community_create_comment(p_organization_id uuid,p_post_id uuid,p_body text) returns uuid
language sql security invoker set search_path='' as $$
 select private.community_create_comment(p_organization_id,p_post_id,p_body);
$$;
revoke all on function private.community_create_comment(uuid,uuid,text), public.community_create_comment(uuid,uuid,text) from public,anon,authenticated;
grant execute on function private.community_create_comment(uuid,uuid,text), public.community_create_comment(uuid,uuid,text) to authenticated;

create function public.community_remove_post(p_organization_id uuid,p_post_id uuid) returns boolean
language sql security invoker set search_path='' as $$
 select private.community_remove_post(p_organization_id,p_post_id);
$$;
revoke all on function private.community_remove_post(uuid,uuid), public.community_remove_post(uuid,uuid) from public,anon,authenticated;
grant execute on function private.community_remove_post(uuid,uuid), public.community_remove_post(uuid,uuid) to authenticated;

create function public.community_remove_comment(p_organization_id uuid,p_comment_id uuid) returns boolean
language sql security invoker set search_path='' as $$
 select private.community_remove_comment(p_organization_id,p_comment_id);
$$;
revoke all on function private.community_remove_comment(uuid,uuid), public.community_remove_comment(uuid,uuid) from public,anon,authenticated;
grant execute on function private.community_remove_comment(uuid,uuid), public.community_remove_comment(uuid,uuid) to authenticated;

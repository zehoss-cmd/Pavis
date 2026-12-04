-- The private patent registry is never used as the marketplace response.
-- Only reviewed, independently authored listing fields leave the owning workspace.
create table private.marketplace_listings (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null,
 asset_id uuid not null,
 public_id uuid not null unique default gen_random_uuid(),
 stage text not null default 'draft' check(stage in ('draft','published','withdrawn')),
 revision integer not null default 1 check(revision>0),
 category text not null check(category in ('food','chemicals','materials','electronics','software','medical','manufacturing','other')),
 mode text not null check(mode in ('assignment','license','either')),
 headline text not null check(headline=btrim(headline) and char_length(headline) between 4 and 80),
 summary text not null check(summary=btrim(summary) and char_length(summary) between 16 and 500),
 approved_at timestamptz,
 approved_by uuid references auth.users(id) on delete set null,
 approved_status text check(approved_status in ('pending','granted')),
 unique(organization_id,asset_id),
 foreign key(organization_id,asset_id) references public.patent_assets(organization_id,id) on delete cascade,
 check(stage<>'published' or (approved_at is not null and approved_status is not null))
);
create index marketplace_listings_feed on private.marketplace_listings(approved_at desc,public_id desc) where stage='published';
alter table private.marketplace_listings enable row level security;
revoke all on private.marketplace_listings from public,anon,authenticated;

create function private.marketplace_role(p_org uuid) returns text
 language sql stable security definer set search_path='' as $$
  select m.role from public.organization_members m
  where m.organization_id=p_org and m.user_id=auth.uid() and m.status='active';
$$;
revoke all on function private.marketplace_role(uuid) from public,anon,authenticated;
create function private.marketplace_lock_role(p_org uuid) returns text
 language sql volatile security definer set search_path='' as $$
  select m.role from public.organization_members m
  where m.organization_id=p_org and m.user_id=auth.uid() and m.status='active'
  for share;
$$;
revoke all on function private.marketplace_lock_role(uuid) from public,anon,authenticated;

-- Guard obvious identifiers. Human review remains required; this is not anonymization by itself.
create function private.marketplace_contains_identifier(p_org uuid,p_asset public.patent_assets,p_text text) returns boolean
 language sql stable security definer set search_path='' as $$
  select p_text ~* '(https?://|www[.]|@|[[:digit:]][[:space:]/.-]*[[:digit:]][[:space:]/.-]*[[:digit:]][[:space:]/.-]*[[:digit:]][[:space:]/.-]*[[:digit:]][[:space:]/.-]*[[:digit:]][[:space:]/.-]*[[:digit:]])'
    or exists (
      select 1 from unnest(array[p_asset.title,p_asset.rights_holder,p_asset.application_number,
                    p_asset.publication_number,p_asset.registration_number,
                    (select name from public.organizations where id=p_org)]
                    || regexp_split_to_array(coalesce(p_asset.inventors,''),'[,;]')) as v(identifier)
      cross join lateral (select regexp_replace(lower(v.identifier),'[^[:alnum:]]','','g') as normalized) as n
      where char_length(n.normalized)>=3
        and position(n.normalized in regexp_replace(lower(p_text),'[^[:alnum:]]','','g'))>0
    );
$$;
revoke all on function private.marketplace_contains_identifier(uuid,public.patent_assets,text) from public,anon,authenticated;

-- Never automatically re-publish a listing after its underlying record changes eligibility.
create function private.marketplace_pause_after_asset_change() returns trigger
 language plpgsql security definer set search_path='' as $$
declare paused_id uuid;
begin
 update private.marketplace_listings l set stage='withdrawn',revision=revision+1
 where l.organization_id=new.organization_id and l.asset_id=new.id and l.stage='published'
 and (old.legal_status is distinct from new.legal_status
   or old.publication_number is distinct from new.publication_number
   or old.registration_number is distinct from new.registration_number
   or old.rights_holder is distinct from new.rights_holder
   or private.marketplace_contains_identifier(new.organization_id,new,l.headline||' '||l.summary))
 returning l.id into paused_id;
 if paused_id is not null then
  insert into public.audit_logs(organization_id,actor_user_id,action,target_id)
  values(new.organization_id,auth.uid(),'marketplace.listing.auto_withdrawn',paused_id);
 end if;
 return new;
end $$;
revoke all on function private.marketplace_pause_after_asset_change() from public,anon,authenticated;
create trigger marketplace_pause_after_asset_change
 after update of legal_status,publication_number,registration_number,rights_holder,title,inventors,application_number
 on public.patent_assets for each row execute function private.marketplace_pause_after_asset_change();


create function public.marketplace_listing_for_asset(p_org uuid,p_asset uuid)
 returns table(stage text,revision integer,category text,mode text,headline text,summary text,can_approve boolean,rights_status text,eligible boolean)
 language plpgsql stable security definer set search_path='' as $$
declare member_role text:=private.marketplace_role(p_org);
begin
 if member_role is null or member_role not in ('admin','ip_manager') then
   raise exception 'not authorized' using errcode='42501';
 end if;
 return query
 select l.stage,coalesce(l.revision,0),l.category,l.mode,l.headline,l.summary,member_role='admin',a.legal_status,
   ((a.legal_status='pending' and nullif(btrim(a.publication_number),'') is not null)
    or (a.legal_status='granted' and (nullif(btrim(a.publication_number),'') is not null or nullif(btrim(a.registration_number),'') is not null)))
 from public.patent_assets a
 left join private.marketplace_listings l on l.organization_id=a.organization_id and l.asset_id=a.id
 where a.organization_id=p_org and a.id=p_asset;
end $$;

create function public.marketplace_save_draft(
 p_org uuid,p_asset uuid,p_revision integer,p_category text,p_mode text,p_headline text,p_summary text
) returns void language plpgsql security definer set search_path='' as $$
declare member_role text:=private.marketplace_lock_role(p_org); a public.patent_assets%rowtype; l private.marketplace_listings%rowtype; h text:=btrim(p_headline); s text:=btrim(p_summary);
begin
 if member_role is null or member_role not in ('admin','ip_manager') then
   raise exception 'not authorized' using errcode='42501';
 end if;
 if p_revision is null or p_revision<0 or h is null or s is null
   or char_length(h) not between 4 and 80 or char_length(s) not between 16 and 500
   or p_category is null or p_category not in ('food','chemicals','materials','electronics','software','medical','manufacturing','other')
   or p_mode is null or p_mode not in ('assignment','license','either') then
   raise exception 'invalid listing fields' using errcode='22023';
 end if;
 -- Lock the asset before the listing for consistent ordering with publication and deletion.
 select * into a from public.patent_assets where organization_id=p_org and id=p_asset for update;
 if not found then raise exception 'asset unavailable' using errcode='P0002'; end if;
 if private.marketplace_contains_identifier(p_org,a,h||' '||s) then
   raise exception 'identifying text is not allowed' using errcode='22023';
 end if;
 select * into l from private.marketplace_listings where organization_id=p_org and asset_id=p_asset for update;
 if not found then
   if p_revision<>0 then raise exception 'stale listing' using errcode='40001'; end if;
   insert into private.marketplace_listings(organization_id,asset_id,category,mode,headline,summary)
   values(p_org,p_asset,p_category,p_mode,h,s) returning * into l;
 else
   if l.stage='published' or l.revision<>p_revision then raise exception 'stale or published listing' using errcode='40001'; end if;
   update private.marketplace_listings set stage='draft',revision=revision+1,category=p_category,mode=p_mode,
   headline=h,summary=s,approved_at=null,approved_by=null,approved_status=null where id=l.id;
 end if;
 insert into public.audit_logs(organization_id,actor_user_id,action,target_id) values(p_org,auth.uid(),'marketplace.listing.draft_saved',l.id);
end $$;

create function public.marketplace_change_stage(
 p_org uuid,p_asset uuid,p_revision integer,p_operation text,p_confirmed boolean
) returns void language plpgsql security definer set search_path='' as $$
declare member_role text:=private.marketplace_lock_role(p_org); a public.patent_assets%rowtype; l private.marketplace_listings%rowtype; event text;
begin
 if member_role is distinct from 'admin' then raise exception 'not authorized' using errcode='42501'; end if;
 select * into a from public.patent_assets where organization_id=p_org and id=p_asset for update;
 if not found then raise exception 'asset unavailable' using errcode='P0002'; end if;
 select * into l from private.marketplace_listings where organization_id=p_org and asset_id=p_asset for update;
 if not found or l.revision is distinct from p_revision then raise exception 'stale listing' using errcode='40001'; end if;
 if p_operation='publish' and l.stage='draft' and p_confirmed is true then
   if not ((a.legal_status='pending' and nullif(btrim(a.publication_number),'') is not null)
     or (a.legal_status='granted' and (nullif(btrim(a.publication_number),'') is not null or nullif(btrim(a.registration_number),'') is not null))) then
     raise exception 'asset not eligible' using errcode='22023';
   end if;
   if private.marketplace_contains_identifier(p_org,a,l.headline||' '||l.summary) then
     raise exception 'identifying text is not allowed' using errcode='22023';
   end if;
   update private.marketplace_listings set stage='published',revision=revision+1,public_id=gen_random_uuid(),
     approved_at=now(),approved_by=auth.uid(),approved_status=a.legal_status where id=l.id;
   event:='marketplace.listing.published';
 elsif p_operation='withdraw' and l.stage='published' then
   update private.marketplace_listings set stage='withdrawn',revision=revision+1 where id=l.id;
   event:='marketplace.listing.withdrawn';
 else
   raise exception 'invalid stage transition' using errcode='22023';
 end if;
 insert into public.audit_logs(organization_id,actor_user_id,action,target_id) values(p_org,auth.uid(),event,l.id);
end $$;

create function public.marketplace_catalog(p_offset integer default 0)
 returns table(listing_id uuid,category text,mode text,headline text,summary text,rights_status text)
 language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(
   select 1 from public.organization_members m where m.user_id=auth.uid() and m.status='active'
 ) then raise exception 'not authorized' using errcode='42501'; end if;
 return query select l.public_id,l.category,l.mode,l.headline,l.summary,l.approved_status
 from private.marketplace_listings l
 join public.patent_assets a on a.organization_id=l.organization_id and a.id=l.asset_id
 where l.stage='published' and a.legal_status=l.approved_status
 and not private.marketplace_contains_identifier(l.organization_id,a,l.headline||' '||l.summary)
 and ((a.legal_status='pending' and nullif(btrim(a.publication_number),'') is not null)
   or (a.legal_status='granted' and (nullif(btrim(a.publication_number),'') is not null or nullif(btrim(a.registration_number),'') is not null)))
 order by l.approved_at desc,l.public_id desc limit 26 offset least(greatest(coalesce(p_offset,0),0),2475);
end $$;

revoke all on function public.marketplace_listing_for_asset(uuid,uuid),public.marketplace_save_draft(uuid,uuid,integer,text,text,text,text),public.marketplace_change_stage(uuid,uuid,integer,text,boolean),public.marketplace_catalog(integer) from public,anon,authenticated;
grant execute on function public.marketplace_listing_for_asset(uuid,uuid),public.marketplace_save_draft(uuid,uuid,integer,text,text,text,text),public.marketplace_change_stage(uuid,uuid,integer,text,boolean),public.marketplace_catalog(integer) to authenticated;

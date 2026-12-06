-- Filter only already-published and eligible public listing fields, before pagination.
create function public.marketplace_catalog_filtered(p_offset integer,p_category text,p_mode text,p_rights text)
 returns table(listing_id uuid,category text,mode text,headline text,summary text,rights_status text)
 language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(
   select 1 from public.organization_members m where m.user_id=auth.uid() and m.status='active'
 ) then raise exception 'not authorized' using errcode='42501'; end if;
 if (p_category is not null and p_category not in ('food','chemicals','materials','electronics','software','medical','manufacturing','other'))
   or (p_mode is not null and p_mode not in ('assignment','license'))
   or (p_rights is not null and p_rights not in ('pending','granted'))
 then raise exception 'invalid filters' using errcode='22023'; end if;
 return query select l.public_id,l.category,l.mode,l.headline,l.summary,l.approved_status
 from private.marketplace_listings l
 join public.patent_assets a on a.organization_id=l.organization_id and a.id=l.asset_id
 where (p_category is null or l.category=p_category)
 and (p_mode is null or l.mode in (p_mode,'either'))
 and (p_rights is null or l.approved_status=p_rights)
 and l.stage='published' and a.legal_status=l.approved_status
 and not private.marketplace_contains_identifier(l.organization_id,a,l.headline||' '||l.summary)
 and ((a.legal_status='pending' and nullif(btrim(a.publication_number),'') is not null)
   or (a.legal_status='granted' and (nullif(btrim(a.publication_number),'') is not null or nullif(btrim(a.registration_number),'') is not null)))
 order by l.approved_at desc,l.public_id desc limit 26 offset least(greatest(coalesce(p_offset,0),0),2475);
end $$;

revoke all on function public.marketplace_catalog_filtered(integer,text,text,text) from public,anon,authenticated;
grant execute on function public.marketplace_catalog_filtered(integer,text,text,text) to authenticated;

-- Preserve the original signature and checks for installed clients and rollback of the app.
create or replace function public.marketplace_catalog(p_offset integer default 0)
 returns table(listing_id uuid,category text,mode text,headline text,summary text,rights_status text)
 language sql stable security invoker set search_path='' as $$
  select * from public.marketplace_catalog_filtered(p_offset,null,null,null);
$$;

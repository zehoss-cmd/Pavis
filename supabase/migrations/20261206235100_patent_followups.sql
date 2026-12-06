-- Internal, user-entered follow-up dates, not statutory deadlines.
create table public.patent_followups (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null,
 asset_id uuid not null,
 title text not null check(title=btrim(title) and char_length(title) between 1 and 120),
 kind text not null check(kind in ('prosecution','maintenance','verification','other')),
 due_date date not null check(due_date between date '1900-01-01' and date '2199-12-31'),
 status text not null default 'open' check(status in ('open','done')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(organization_id,asset_id) references public.patent_assets(organization_id,id) on delete restrict
);
create index patent_followups_queue on public.patent_followups(organization_id,status,due_date,id);
create index patent_followups_asset on public.patent_followups(organization_id,asset_id,due_date,id);
alter table public.patent_followups enable row level security;
revoke all on public.patent_followups from public,anon,authenticated;
grant select,delete on public.patent_followups to authenticated;
grant insert(organization_id,asset_id,title,kind,due_date) on public.patent_followups to authenticated;
grant update(title,kind,due_date,status) on public.patent_followups to authenticated;

create policy patent_followup_read on public.patent_followups for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=patent_followups.organization_id and m.user_id=(select auth.uid()) and m.status='active')
);
create policy patent_followup_write on public.patent_followups for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=patent_followups.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=patent_followups.organization_id and m.user_id=(select auth.uid()) and m.status='active' and m.role in ('admin','ip_manager'))
);

create function private.patent_followup_before_update() returns trigger
 language plpgsql set search_path='' as $$
begin
 new.updated_at:=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond');
 return new;
end $$;
create trigger patent_followup_updated before update on public.patent_followups
 for each row execute function private.patent_followup_before_update();
revoke all on function private.patent_followup_before_update() from public,anon,authenticated;

create function private.patent_followup_audit() returns trigger
 language plpgsql security definer set search_path='' as $$
declare verb text; org uuid; target uuid;
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
 if tg_op='INSERT' then verb:='created'; org:=new.organization_id; target:=new.id;
 elsif tg_op='DELETE' then verb:='removed'; org:=old.organization_id; target:=old.id;
 else
  verb:=case when new.status<>old.status then case when new.status='done' then 'completed' else 'reopened' end else 'updated' end;
  org:=new.organization_id; target:=new.id;
 end if;
 insert into public.audit_logs(organization_id,actor_user_id,action,target_id)
 values(org,auth.uid(),'patent.followup.'||verb,target);
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger patent_followup_log after insert or update or delete on public.patent_followups
 for each row execute function private.patent_followup_audit();
revoke all on function private.patent_followup_audit() from public,anon,authenticated;

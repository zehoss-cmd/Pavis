-- Monotonic token for compare-and-swap on the two editable asset records.
-- Other registry tables keep their existing timestamp behavior.
create function private.bump_asset_edit_version() returns trigger
 language plpgsql set search_path='' as $$
begin
 new.updated_at:=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond');
 return new;
end $$;
revoke all on function private.bump_asset_edit_version() from public,anon,authenticated;
-- Same-timing triggers run alphabetically; run after the existing timestamp triggers.
create trigger zz_asset_edit_version before update on public.patent_assets
 for each row execute function private.bump_asset_edit_version();
create trigger zz_asset_edit_version before update on public.product_assets
 for each row execute function private.bump_asset_edit_version();

alter table public.profiles add column entitlement_changed_at timestamptz;
create function public.notify_entitlement_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set entitlement_changed_at=clock_timestamp() where id=coalesce(new.user_id,old.user_id);
 return null;
end $$;
create trigger learner_entitlement_changed after insert or update or delete on public.entitlements
 for each row execute function public.notify_entitlement_change();
create trigger refresh_paths after insert or update or delete on public.paths
 for each statement execute function public.refresh_catalog_revision();
create trigger refresh_glossary after insert or update or delete on public.glossary
 for each statement execute function public.refresh_catalog_revision();
create trigger refresh_settings after insert or update or delete on public.app_settings
 for each statement execute function public.refresh_catalog_revision();
revoke all on function public.notify_entitlement_change() from public;


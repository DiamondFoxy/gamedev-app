insert into public.app_settings(id,value) values('assets','{"unity_starter":"","unreal_starter":"","unity_helper":"","unreal_helper":""}');
create function public.engine_asset(asset_id text) returns text language plpgsql stable security definer set search_path='' as $$
declare result text;
begin
 if not public.has_pro() then raise exception 'Pro access required'; end if;
 if asset_id not in ('unity_starter','unreal_starter','unity_helper','unreal_helper') then raise exception 'Asset unavailable'; end if;
 select value->>asset_id into result from public.app_settings where id='assets';
 return nullif(result,'');
end $$;
revoke all on function public.engine_asset(text) from public;
grant execute on function public.engine_asset(text) to authenticated;


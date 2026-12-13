update public.app_settings set value=value || '{"godot_starter":"","godot_helper":""}'::jsonb where id='assets';
create or replace function public.engine_asset(asset_id text) returns text
language plpgsql stable security definer set search_path='' as $$
declare result text;
begin
 if not public.has_pro() then raise exception 'Pro access required'; end if;
 if asset_id not in ('unity_starter','unreal_starter','unity_helper','unreal_helper','godot_starter','godot_helper') then
  raise exception 'Asset unavailable';
 end if;
 select value->>asset_id into result from public.app_settings where id='assets';
 return nullif(result,'');
end $$;


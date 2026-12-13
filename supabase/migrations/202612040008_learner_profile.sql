alter table public.profiles add column avatar_path text not null default '';
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',false,2097152,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
create policy own_avatar_objects on storage.objects for all to authenticated
using(bucket_id='avatars' and split_part(name,'/',1)=(select auth.uid())::text)
with check(bucket_id='avatars' and split_part(name,'/',1)=(select auth.uid())::text);

create function public.update_my_profile(name_value text, avatar_value text)
returns void language plpgsql security definer set search_path='' as $$
declare learner uuid := auth.uid();
begin
 if learner is null then raise exception 'Sign in required'; end if;
 if name_value is null or char_length(btrim(name_value))>80 then raise exception 'Name must be 80 characters or fewer'; end if;
 if avatar_value is null or (avatar_value<>'' and (split_part(avatar_value,'/',1)<>learner::text or avatar_value !~ '^[0-9a-f-]+/[A-Za-z0-9_.-]+$')) then
  raise exception 'Invalid avatar path';
 end if;
 update public.profiles set display_name=btrim(name_value),avatar_path=avatar_value where id=learner;
end $$;
revoke all on function public.update_my_profile(text,text) from public;
grant execute on function public.update_my_profile(text,text) to authenticated;


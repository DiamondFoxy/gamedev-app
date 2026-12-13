create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  role text not null default 'free' check (role in ('free','pro','admin')),
  created_at timestamptz not null default now()
);

create table public.entitlements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('stripe','revenuecat','trial')),
  reference text not null,
  expires_at timestamptz,
  active boolean not null,
  updated_at timestamptz not null default now(),
  primary key (provider, reference)
);
create index entitlements_user on public.entitlements(user_id);

create function public.new_profile() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,email,display_name)
  values (new.id,coalesce(new.email,''),left(coalesce(new.raw_user_meta_data->>'full_name',''),100))
  on conflict do nothing;
  return new;
end $$;
create trigger create_learner after insert on auth.users for each row execute function public.new_profile();
insert into public.profiles(id,email) select id,coalesce(email,'') from auth.users on conflict do nothing;

create function public.current_role_name() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select case when p.role in ('admin','pro') then p.role
   when exists (select 1 from public.entitlements e where e.user_id=p.id and e.active
     and (e.expires_at is null or e.expires_at>now())) then 'pro' else 'free' end
   from public.profiles p where p.id=auth.uid()),'guest')
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path='' as $$ select public.current_role_name()='admin' $$;
create function public.has_pro() returns boolean
language sql stable security definer set search_path='' as $$ select public.current_role_name() in ('pro','admin') $$;

create table public.paths (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  title text not null check (length(title) between 1 and 200),
  description text not null default '', category text not null, difficulty text not null,
  pro boolean not null default false, position integer not null default 0, cover text not null default ''
);
create table public.lessons (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  path_id text not null references public.paths(id) on delete cascade,
  title text not null check (length(title) between 1 and 200),
  pro boolean not null default false, position integer not null default 0,
  duration integer not null check (duration between 1 and 600),
  steps jsonb not null check (jsonb_typeof(steps)='array' and jsonb_array_length(steps) between 1 and 100),
  quiz jsonb not null check (jsonb_typeof(quiz)='object' and quiz ?& array['question','choices','answer'] and
    jsonb_typeof(quiz->'choices')='array' and jsonb_typeof(quiz->'answer')='number'),
  video text not null default ''
);
create index lessons_path on public.lessons(path_id,position);
create table public.glossary (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  term text not null check (length(term) between 1 and 100),
  category text not null, definition text not null, image text not null default ''
);
create table public.app_settings (
  id text primary key, value jsonb not null
);
insert into public.app_settings values
 ('branding','{"name":"[App Name]","tagline":"Make your first game, step by step.","logo":"","icon":"","hero":""}'),
 ('app','{"maintenance":false,"announcement":""}'),
 ('pricing','{"monthly":8,"yearly":59,"currency":"USD"}');

create table public.progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson text not null references public.lessons(id) on delete cascade,
  kind text not null check (kind in ('step','quiz','complete')),
  index integer not null check (index>=0),
  choice integer,
  created_at timestamptz not null default now(),
  primary key(user_id,lesson,kind,index)
);
create index progress_period on public.progress(user_id,created_at,kind);
create table public.account_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_lesson text references public.lessons(id) on delete set null,
  guest_imported_at timestamptz
);

alter table public.profiles enable row level security;
alter table public.entitlements enable row level security;
alter table public.paths enable row level security;
alter table public.lessons enable row level security;
alter table public.glossary enable row level security;
alter table public.app_settings enable row level security;
alter table public.progress enable row level security;
alter table public.account_state enable row level security;

revoke all on public.profiles,public.entitlements,public.paths,public.lessons,public.glossary,
 public.app_settings,public.progress,public.account_state from anon,authenticated;
grant select on public.paths,public.glossary,public.app_settings to anon,authenticated;
grant select on public.profiles,public.progress,public.account_state,public.lessons to authenticated;
grant insert,update,delete on public.paths,public.lessons,public.glossary,public.app_settings to authenticated;

create policy profile_owner_or_admin on public.profiles for select using (id=(select auth.uid()) or (select public.is_admin()));
create policy own_progress on public.progress for select using (user_id=(select auth.uid()));
create policy own_state on public.account_state for select using (user_id=(select auth.uid()));
create policy public_paths on public.paths for select using (true);
create policy public_glossary on public.glossary for select using (true);
create policy public_settings on public.app_settings for select using (id in ('branding','app','pricing') or (select public.is_admin()));
create policy admins_paths on public.paths for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admins_lessons on public.lessons for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admins_glossary on public.glossary for all using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admins_settings on public.app_settings for all using ((select public.is_admin())) with check ((select public.is_admin()));

create function public.catalog() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'paths',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('lessons',coalesce(
    (select jsonb_agg(to_jsonb(l)-'steps'-'quiz'-'video' order by l.position,l.id)
     from public.lessons l where l.path_id=p.id),'[]'::jsonb)) order by p.position,p.id) from public.paths p),'[]'::jsonb),
  'glossary',coalesce((select jsonb_agg(to_jsonb(g) order by g.term) from public.glossary g),'[]'::jsonb))
$$;

create function public.lesson_content(lesson_id text) returns jsonb
language sql stable security definer set search_path='' as $$
 select to_jsonb(l) || jsonb_build_object('quiz',case when auth.uid() is null then l.quiz else l.quiz-'answer' end,
   'video',case when public.has_pro() then l.video else '' end)
 from public.lessons l join public.paths p on p.id=l.path_id
 where l.id=lesson_id and (not (l.pro or p.pro) or public.has_pro())
$$;

create function public.record_activity(lesson_id text, activity_kind text, activity_index integer, answer integer default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 learner uuid := auth.uid();
 item public.lessons%rowtype;
 paid boolean;
 inserted integer;
begin
 if learner is null then raise exception 'Sign in required'; end if;
 perform 1 from public.profiles where id=learner for update;
 select l.* into item from public.lessons l where l.id=lesson_id;
 if not found then raise exception 'Lesson unavailable'; end if;
 select pro into paid from public.paths where id=item.path_id;
 if (item.pro or paid) and not public.has_pro() then raise exception 'Pro access required'; end if;
 if activity_kind='step' then
  if activity_index is null or activity_index<0 or activity_index>=jsonb_array_length(item.steps) then raise exception 'Invalid step'; end if;
 elsif activity_kind='quiz' then
  if activity_index is distinct from 0 or answer is null or answer is distinct from (item.quiz->>'answer')::integer then
   raise exception 'Incorrect answer';
  end if;
 elsif activity_kind='complete' then
  if activity_index is distinct from 0 or not exists (
    select 1 from public.progress where user_id=learner and lesson=lesson_id and kind='quiz') or exists (
    select 1 from generate_series(0,jsonb_array_length(item.steps)-1) step
    where not exists (select 1 from public.progress where user_id=learner and lesson=lesson_id and kind='step' and index=step))
  then raise exception 'Complete the steps and quiz first'; end if;
 else raise exception 'Invalid activity';
 end if;
 insert into public.progress(user_id,lesson,kind,index,choice)
 values (learner,lesson_id,activity_kind,activity_index,case when activity_kind='quiz' then answer end)
 on conflict do nothing;
 get diagnostics inserted=row_count;
 return inserted>0;
end $$;

create function public.save_resume(lesson_id text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.lesson_content(lesson_id) is null then raise exception 'Lesson unavailable'; end if;
 insert into public.account_state(user_id,last_lesson) values (auth.uid(),lesson_id)
 on conflict (user_id) do update set last_lesson=excluded.last_lesson;
end $$;

create function public.import_guest(activities jsonb, last_lesson text default null) returns integer
language plpgsql security definer set search_path='' as $$
declare
 learner uuid := auth.uid();
 entry record;
 imported integer := 0;
begin
 if learner is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(activities) is distinct from 'array' or jsonb_array_length(activities)>1000 then raise exception 'Invalid import'; end if;
 perform 1 from public.profiles where id=learner for update;
 if exists(select 1 from public.account_state where user_id=learner and guest_imported_at is not null) then return -1; end if;
 perform set_config('app.importing_guest','true',true);
 for entry in select a.* from jsonb_to_recordset(activities) a(lesson text,kind text,index integer,choice integer)
   join public.lessons l on l.id=a.lesson join public.paths p on p.id=l.path_id
   where not (l.pro or p.pro) order by case a.kind when 'step' then 0 when 'quiz' then 1 else 2 end
 loop
  begin
   if public.record_activity(entry.lesson,entry.kind,entry.index,entry.choice) then imported:=imported+1; end if;
  exception when raise_exception then null;
  end;
 end loop;
 if last_lesson is not null and public.lesson_content(last_lesson) is not null then perform public.save_resume(last_lesson); end if;
 insert into public.account_state(user_id,guest_imported_at) values (learner,now())
 on conflict(user_id) do update set guest_imported_at=excluded.guest_imported_at;
 return imported;
end $$;

revoke all on function public.new_profile() from public;
revoke all on function public.current_role_name(),public.is_admin(),public.has_pro(),public.catalog(),public.lesson_content(text) from public;
grant execute on function public.current_role_name(),public.is_admin(),public.has_pro(),public.catalog(),public.lesson_content(text) to anon,authenticated;
revoke all on function public.record_activity(text,text,integer,integer),public.save_resume(text),public.import_guest(jsonb,text) from public;
grant execute on function public.record_activity(text,text,integer,integer),public.save_resume(text),public.import_guest(jsonb,text) to authenticated;
alter publication supabase_realtime add table public.paths,public.glossary,public.app_settings,public.progress,public.account_state,public.profiles;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values
 ('public-media','public-media',true,10485760,array['image/png','image/jpeg','image/webp','image/gif']),
 ('pro-media','pro-media',false,104857600,array['video/mp4','video/webm','application/zip','application/gzip','application/octet-stream','image/png','image/jpeg','image/webp']);
create policy public_assets on storage.objects for select using (bucket_id='public-media');
create policy pro_assets on storage.objects for select using (bucket_id='pro-media' and (select public.has_pro()));
create policy admin_assets on storage.objects for all using (bucket_id in ('public-media','pro-media') and (select public.is_admin()))
 with check (bucket_id in ('public-media','pro-media') and (select public.is_admin()));



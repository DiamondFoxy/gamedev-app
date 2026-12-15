-- Learner Plus: a weekly tier with advanced paths, the Code Lab and the
-- Unity/Unreal helper plugins. Creator Tier keeps starter projects,
-- certificates and the badge.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
 check (role in ('free','plus','pro','admin'));
alter table public.entitlements add column tier text not null default 'pro'
 check (tier in ('plus','pro'));

create or replace function public.current_role_name() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select case
   when p.role in ('admin','pro') then p.role
   when exists (select 1 from public.entitlements e where e.user_id=p.id and e.active and e.tier='pro'
     and (e.expires_at is null or e.expires_at>now())) then 'pro'
   when p.role='plus' then 'plus'
   when exists (select 1 from public.entitlements e where e.user_id=p.id and e.active and e.tier='plus'
     and (e.expires_at is null or e.expires_at>now())) then 'plus'
   else 'free' end
   from public.profiles p where p.id=auth.uid()),'guest')
$$;
create function public.has_plus() returns boolean
language sql stable security definer set search_path='' as $$ select public.current_role_name() in ('plus','pro','admin') $$;
revoke all on function public.has_plus() from public;
grant execute on function public.has_plus() to anon,authenticated;

create or replace function public.lesson_content(lesson_id text) returns jsonb
language sql stable security definer set search_path='' as $$
 select to_jsonb(l) || jsonb_build_object('quiz',case when auth.uid() is null then l.quiz else l.quiz-'answer' end,
   'video',case when public.has_plus() then l.video else '' end)
 from public.lessons l join public.paths p on p.id=l.path_id
 where l.id=lesson_id and (not (l.pro or p.pro) or public.has_plus())
$$;

create or replace function public.lab_exercise(exercise_key text) returns jsonb
language sql stable security definer set search_path='' as $$
 select to_jsonb(e)-'solution'-'hints' || jsonb_build_object('hint_count',jsonb_array_length(e.hints))
 from public.lab_exercises e where e.id=exercise_key and (not e.pro or public.has_plus())
$$;

create or replace function public.record_activity(lesson_id text, activity_kind text, activity_index integer, answer integer default null)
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
 if (item.pro or paid) and not public.has_plus() then raise exception 'Learner Plus or Creator Tier required'; end if;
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

create or replace function public.engine_asset(asset_id text) returns text
language plpgsql stable security definer set search_path='' as $$
declare result text;
begin
 if asset_id not in ('unity_starter','unreal_starter','unity_helper','unreal_helper','godot_starter','godot_helper') then
  raise exception 'Asset unavailable';
 end if;
 if asset_id like '%_helper' then
  if not public.has_plus() then raise exception 'Learner Plus or Creator Tier required'; end if;
 elsif not public.has_pro() then raise exception 'Creator Tier required';
 end if;
 select value->>asset_id into result from public.app_settings where id='assets';
 return nullif(result,'');
end $$;

drop policy if exists pro_assets on storage.objects;
create policy pro_assets on storage.objects for select using (
 bucket_id='pro-media' and ((select public.has_pro()) or ((select public.has_plus()) and name not ilike '%starter%')));

create or replace function public.admin_change_user(learner uuid,new_role text default null,reset_progress boolean default false) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(712001);
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if learner=auth.uid() and new_role is not null then raise exception 'An administrator cannot change their own role'; end if;
 perform 1 from public.profiles where id=learner for update;
 if not found then raise exception 'Learner not found'; end if;
 if new_role is not null then
  if new_role not in ('free','plus','pro','admin') then raise exception 'Invalid role'; end if;
  update public.profiles set role=new_role where id=learner;
 end if;
 if reset_progress then
  delete from public.progress where user_id=learner;
  update public.account_state set last_lesson=null where user_id=learner;
  update public.reward_wallet set xp=0 where user_id=learner;
 end if;
end $$;

drop function public.apply_billing_event(text,text,timestamptz,uuid,text,timestamptz,boolean,bigint,text);
create function public.apply_billing_event(
 source text,event_key text,moment timestamptz,learner uuid,subscription text,
 expiration timestamptz,enabled boolean,amount bigint default null,currency_code text default null,
 plan text default 'pro'
) returns void language plpgsql security definer set search_path='' as $$
declare inserted integer;
begin
 if source not in ('stripe','revenuecat') then raise exception 'Unsupported billing provider'; end if;
 if plan not in ('plus','pro') then raise exception 'Unsupported plan'; end if;
 insert into public.billing_events(provider,event_id,observed_at,amount_minor,currency)
 values(source,event_key,moment,amount,currency_code) on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=0 or subscription is null then return; end if;
 insert into public.entitlements(user_id,provider,reference,active,expires_at,observed_at,tier)
 values(learner,source,subscription,enabled,expiration,moment,plan)
 on conflict(provider,reference) do update set
  active=excluded.active,expires_at=excluded.expires_at,observed_at=excluded.observed_at,tier=excluded.tier,updated_at=now()
 where public.entitlements.user_id=excluded.user_id and public.entitlements.observed_at<=excluded.observed_at;
end $$;
revoke all on function public.apply_billing_event(text,text,timestamptz,uuid,text,timestamptz,boolean,bigint,text,text) from public,anon,authenticated;
grant execute on function public.apply_billing_event(text,text,timestamptz,uuid,text,timestamptz,boolean,bigint,text,text) to service_role;

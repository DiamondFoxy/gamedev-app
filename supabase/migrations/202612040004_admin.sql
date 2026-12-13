create table public.public_revision (id integer primary key, changed_at timestamptz not null default now());
insert into public.public_revision(id) values(1);
alter table public.public_revision enable row level security;
revoke all on public.public_revision from anon,authenticated;
grant select on public.public_revision to anon,authenticated;
create policy public_revision_read on public.public_revision for select using (true);
alter publication supabase_realtime add table public.public_revision;
create function public.refresh_catalog_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.public_revision set changed_at=clock_timestamp() where id=1;
 return null;
end $$;
create trigger refresh_lessons after insert or update or delete on public.lessons
 for each statement execute function public.refresh_catalog_revision();

create function public.admin_summary() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 return jsonb_build_object(
  'users',(select count(*) from public.profiles),
  'subscribers',(select count(distinct user_id) from public.entitlements where active and provider in ('stripe','revenuecat') and (expires_at is null or expires_at>now())),
  'completed',(select count(*) from public.progress where kind='complete'),
  'revenue',coalesce((select jsonb_object_agg(currency,total) from (
   select currency,sum(amount_minor) total from public.billing_events where currency is not null group by currency
  ) income),'{}'::jsonb),
  'chart',coalesce((select jsonb_agg(jsonb_build_object('date',d.day::date,'count',(
   select count(*) from public.progress p where p.kind='complete' and p.created_at>=d.day and p.created_at<d.day+interval '1 day'
  )) order by d.day) from generate_series(public.quest_start('daily',now())-interval '13 days',public.quest_start('daily',now()),interval '1 day') d(day)),'[]'::jsonb));
end $$;

create function public.admin_change_user(learner uuid,new_role text default null,reset_progress boolean default false) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(712001);
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if learner=auth.uid() and new_role is not null then raise exception 'An administrator cannot change their own role'; end if;
 perform 1 from public.profiles where id=learner for update;
 if not found then raise exception 'Learner not found'; end if;
 if new_role is not null then
  if new_role not in ('free','pro','admin') then raise exception 'Invalid role'; end if;
  update public.profiles set role=new_role where id=learner;
 end if;
 if reset_progress then
  delete from public.progress where user_id=learner;
  update public.account_state set last_lesson=null where user_id=learner;
  update public.reward_wallet set xp=0 where user_id=learner;
 end if;
end $$;

create function public.admin_reorder(collection text,keys text[], parent text default null) returns void
language plpgsql security definer set search_path='' as $$
declare actual integer;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if collection='paths' then
  lock table public.paths in share row exclusive mode;
  select count(*) into actual from public.paths;
 elsif collection='lessons' and parent is not null then
  lock table public.lessons in share row exclusive mode;
  select count(*) into actual from public.lessons where path_id=parent;
 else raise exception 'Unknown collection';
 end if;
 if cardinality(keys) is distinct from actual or (select count(distinct key) from unnest(keys) key)<>actual then raise exception 'Reload the collection before reordering'; end if;
 if collection='paths' then
  update public.paths set position=ordinality-1 from unnest(keys) with ordinality as ranked(key,ordinality) where id=ranked.key;
 else
  update public.lessons set position=ordinality-1 from unnest(keys) with ordinality as ranked(key,ordinality) where id=ranked.key and path_id=parent;
 end if;
 get diagnostics actual=row_count;
 if actual<>cardinality(keys) then raise exception 'Reload the collection before reordering'; end if;
end $$;
revoke all on function public.admin_summary(),public.admin_change_user(uuid,text,boolean),public.admin_reorder(text,text[],text),public.refresh_catalog_revision() from public;
grant execute on function public.admin_summary(),public.admin_change_user(uuid,text,boolean),public.admin_reorder(text,text[],text) to authenticated;


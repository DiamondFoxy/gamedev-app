create table public.account_preferences(
  user_id uuid not null references public.profiles(id) on delete cascade,
  field text not null,
  value jsonb not null,
  updated_at timestamptz not null,
  primary key(user_id,field)
);
alter table public.account_preferences enable row level security;
revoke all on public.account_preferences from anon,authenticated;
grant select on public.account_preferences to authenticated;
create policy own_preferences on public.account_preferences for select to authenticated using ((select auth.uid())=user_id);

create function public.sync_preference(field_key text, field_value jsonb, changed_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if field_key not in ('theme','scale','density','accent','fontSize','codeTheme','frame','badge','sidebar','widgets','language','surface','pinned')
   or changed_at is null or field_value is null or octet_length(field_value::text)>3000
 then raise exception 'Invalid preference'; end if;
 insert into public.account_preferences values(auth.uid(),field_key,field_value,least(changed_at,now()+interval '1 minute'))
 on conflict(user_id,field) do update set value=excluded.value,updated_at=excluded.updated_at
 where account_preferences.updated_at < excluded.updated_at;
end $$;

create table public.reward_sync_receipts(
  user_id uuid not null references public.profiles(id) on delete cascade,
  receipt uuid not null,
  result jsonb,
  primary key(user_id,receipt)
);
alter table public.reward_sync_receipts enable row level security;
revoke all on public.reward_sync_receipts from anon,authenticated;

create function public.sync_reward(receipt_id uuid, action_name text, item_key text, queued_at timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result_value jsonb;
declare inserted integer;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 insert into public.reward_sync_receipts(user_id,receipt) values(auth.uid(),receipt_id)
 on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=0 then
   select result into result_value from public.reward_sync_receipts where user_id=auth.uid() and receipt=receipt_id;
   return result_value;
 end if;
 if action_name in ('checkin','quest') and (queued_at is null or
   public.quest_start('daily',queued_at) is distinct from public.quest_start('daily',now()))
 then raise exception 'This reward belongs to an earlier day'; end if;
 result_value:=public.reward_action(action_name,item_key);
 update public.reward_sync_receipts set result=result_value where user_id=auth.uid() and receipt=receipt_id;
 return result_value;
end $$;

revoke all on function public.sync_preference(text,jsonb,timestamptz),public.sync_reward(uuid,text,text,timestamptz) from public;
grant execute on function public.sync_preference(text,jsonb,timestamptz),public.sync_reward(uuid,text,text,timestamptz) to authenticated;


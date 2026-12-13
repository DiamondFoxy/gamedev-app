insert into public.app_settings values ('rewards','{"rules":{"id":"main","check_in":[10,15,20,25,30,35,75],"step_xp":5,"quiz_xp":10,"complete_xp":25,"level_xp":100},"quests":[{"id":"step-daily","title":"Practice a step","period":"daily","kind":"step","target":2,"gems":10},{"id":"quiz-daily","title":"Pass a knowledge check","period":"daily","kind":"quiz","target":1,"gems":15},{"id":"lesson-daily","title":"Finish a lesson","period":"daily","kind":"complete","target":1,"gems":20},{"id":"weekly","title":"Weekly Milestone","period":"weekly","kind":"step","target":3,"gems":150},{"id":"monthly","title":"Monthly Master","period":"monthly","kind":"complete","target":10,"gems":500}],"shop":[{"id":"pixel","title":"Pixel Pioneer Badge","kind":"badge","price":75,"description":"A badge for your game development profile.","image":"","content":""},{"id":"neon","title":"Cyber Neon Theme","kind":"theme","price":120,"description":"A crisp cyan accent on a midnight background.","image":"","content":""},{"id":"retro","title":"Retro DevKit Theme","kind":"theme","price":140,"description":"An amber accent for your studio.","image":"","content":""},{"id":"gold","title":"Golden Creator Frame","kind":"frame","price":150,"description":"A gold ring for your avatar.","image":"","content":""},{"id":"holo","title":"Holo Prism Frame","kind":"frame","price":180,"description":"A teal ring for your avatar.","image":"","content":""},{"id":"juice","title":"Game Juice Mini-Workshop","kind":"lesson","price":200,"description":"Add impact to a jump with feedback you can tune.","image":"","content":"Record a jump without effects. Add a brief landing sound, a dust burst, and a slight squash. Change one parameter at a time and compare the feel with your original recording."},{"id":"freeze","title":"Streak Freeze","kind":"freeze","price":55,"description":"Automatically covers one missed check-in day.","image":"","content":""},{"id":"trial","title":"3-Day Pro Trial Pass","kind":"trial","price":300,"description":"Unlock Pro for three days, once every 90 days.","image":"","content":""}],"achievements":[{"id":"first-step","title":"First Step","kind":"step","target":1},{"id":"first-lesson","title":"First Lesson","kind":"complete","target":1},{"id":"builder","title":"Game Builder","kind":"complete","target":10}]}');
drop policy public_settings on public.app_settings;
create policy public_settings on public.app_settings for select using (id in ('branding','app','pricing') or (select public.is_admin()));

create table public.reward_wallet (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 xp bigint not null default 0 check(xp>=0), gems integer not null default 0 check(gems>=0),
 streak integer not null default 0 check(streak>=0), last_checkin date, trial_at timestamptz
);
create table public.reward_claims (
 user_id uuid not null references public.profiles(id) on delete cascade,
 claim_key text not null, claimed_at timestamptz not null default now(),
 primary key(user_id,claim_key)
);
create table public.reward_inventory (
 user_id uuid not null references public.profiles(id) on delete cascade,
 item text not null, quantity integer not null check(quantity>=0),
 primary key(user_id,item)
);
alter table public.reward_wallet enable row level security;
alter table public.reward_claims enable row level security;
alter table public.reward_inventory enable row level security;
revoke all on public.reward_wallet,public.reward_claims,public.reward_inventory from anon,authenticated;
grant select on public.reward_wallet,public.reward_claims,public.reward_inventory to authenticated;
create policy own_wallet on public.reward_wallet for select using (user_id=(select auth.uid()));
create policy own_claims on public.reward_claims for select using (user_id=(select auth.uid()));
create policy own_inventory on public.reward_inventory for select using (user_id=(select auth.uid()));
alter publication supabase_realtime add table public.reward_wallet,public.reward_claims,public.reward_inventory;

create function public.reward_config() returns jsonb language sql stable security definer set search_path='' as $$
 select value||jsonb_build_object('shop',coalesce((select jsonb_agg(item-'content')
 from jsonb_array_elements(value->'shop') item),'[]'::jsonb)) from public.app_settings where id='rewards'
$$;
create function public.award_activity_xp() returns trigger language plpgsql security definer set search_path='' as $$
declare amount integer;
begin
 select greatest(0,least(10000,coalesce((value->'rules'->>(new.kind||'_xp'))::integer,0))) into amount
 from public.app_settings where id='rewards';
 insert into public.reward_wallet(user_id,xp) values(new.user_id,coalesce(amount,0))
 on conflict(user_id) do update set xp=public.reward_wallet.xp+excluded.xp;
 return new;
end $$;
create trigger progress_xp after insert on public.progress for each row execute function public.award_activity_xp();

create function public.quest_start(period text, moment timestamptz) returns timestamptz
language sql immutable set search_path='' as $$
 select case period when 'daily' then date_trunc('day',moment at time zone 'UTC') at time zone 'UTC'
 when 'weekly' then date_trunc('week',moment at time zone 'UTC') at time zone 'UTC'
 when 'monthly' then date_trunc('month',moment at time zone 'UTC') at time zone 'UTC' end
$$;

create function public.reward_action(action text, item_id text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 learner uuid := auth.uid();
 clock timestamptz := now();
 today date := (clock at time zone 'UTC')::date;
 config jsonb;
 wallet public.reward_wallet%rowtype;
 product jsonb;
 period_start timestamptz;
 claim_id text;
 amount integer;
 new_streak integer;
 gap integer;
 freeze_count integer;
begin
 if learner is null then raise exception 'Sign in required'; end if;
 select value into strict config from public.app_settings where id='rewards';
 perform 1 from public.profiles where id=learner for update;
 insert into public.reward_wallet(user_id) values(learner) on conflict do nothing;
 select * into strict wallet from public.reward_wallet where user_id=learner for update;

 if action='checkin' then
  claim_id:='checkin:'||today;
  if wallet.last_checkin=today then raise exception 'Already checked in today'; end if;
  gap:=today-wallet.last_checkin;
  select coalesce(sum(quantity),0) into freeze_count from public.reward_inventory where user_id=learner and item='freeze';
  new_streak:=1;
  if gap=1 then
   new_streak:=wallet.streak+1;
  elsif gap>1 and gap-1<=freeze_count then
   update public.reward_inventory set quantity=quantity-(gap-1) where user_id=learner and item='freeze';
   new_streak:=wallet.streak+1;
  end if;
  amount:=(config->'rules'->'check_in'->>((new_streak-1)%7))::integer;
  if amount is null or amount not between 0 and 10000 then raise exception 'Invalid check-in reward'; end if;
  insert into public.reward_claims values(learner,claim_id,clock);
  update public.reward_wallet set streak=new_streak,last_checkin=today,gems=gems+amount where user_id=learner;

 elsif action='quest' then
  select value into product from jsonb_array_elements(config->'quests') where value->>'id'=item_id limit 1;
  period_start:=public.quest_start(product->>'period',clock);
  if period_start is null or (product->>'target')::integer is null or (product->>'target')::integer<1 then raise exception 'Quest unavailable'; end if;
  if (select count(*) from public.progress where user_id=learner and kind=product->>'kind' and created_at>=period_start and created_at<=clock)
   < (product->>'target')::integer then raise exception 'Quest goal has not been reached'; end if;
  amount:=(product->>'gems')::integer;
  if amount is null or amount not between 0 and 10000 then raise exception 'Invalid quest reward'; end if;
  claim_id:='quest:'||item_id||':'||(period_start at time zone 'UTC')::date;
  if exists(select 1 from public.reward_claims where user_id=learner and claim_key=claim_id) then raise exception 'Quest already claimed'; end if;
  insert into public.reward_claims values(learner,claim_id,clock);
  update public.reward_wallet set gems=gems+amount where user_id=learner;

 elsif action='buy' then
  select value into product from jsonb_array_elements(config->'shop') where value->>'id'=item_id limit 1;
  amount:=(product->>'price')::integer;
  if amount is null or amount not between 1 and 100000 then raise exception 'Item unavailable'; end if;
  if wallet.gems<amount then raise exception 'You need more gems'; end if;
  if product->>'kind' not in ('trial','freeze') and exists(select 1 from public.reward_inventory where user_id=learner and reward_inventory.item=item_id) then
   raise exception 'Item already unlocked';
  end if;
  if product->>'kind'='trial' then
   if public.has_pro() then raise exception 'You already have Pro'; end if;
   if wallet.trial_at>clock-interval '90 days' then raise exception 'Trial already used in the past 90 days'; end if;
   insert into public.entitlements(user_id,provider,reference,expires_at,active)
    values(learner,'trial',learner::text,clock+interval '3 days',true)
    on conflict(provider,reference) do update set expires_at=excluded.expires_at,active=true,updated_at=clock;
   update public.reward_wallet set trial_at=clock where user_id=learner;
  else
   insert into public.reward_inventory(user_id,item,quantity) values(learner,item_id,1)
    on conflict(user_id,item) do update set quantity=public.reward_inventory.quantity+1;
  end if;
  update public.reward_wallet set gems=gems-amount where user_id=learner;
  amount:=-amount;
 else raise exception 'Unknown reward action';
 end if;
 return jsonb_build_object('gems',amount,'server_time',clock);
end $$;

create function public.bonus_lesson(item_id text) returns text language sql stable security definer set search_path='' as $$
 select item->>'content' from public.app_settings settings cross join lateral jsonb_array_elements(settings.value->'shop') item
 where settings.id='rewards' and item->>'id'=item_id and item->>'kind'='lesson' and exists(
  select 1 from public.reward_inventory where user_id=auth.uid() and reward_inventory.item=item_id and quantity>0)
$$;
revoke all on function public.reward_config(),public.award_activity_xp(),public.reward_action(text,text),public.bonus_lesson(text) from public;
grant execute on function public.reward_config() to anon,authenticated;
grant execute on function public.reward_action(text,text),public.bonus_lesson(text) to authenticated;



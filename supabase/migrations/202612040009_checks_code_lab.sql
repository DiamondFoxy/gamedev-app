create table public.lab_exercises (
 id text primary key check (id ~ '^[a-z0-9-]{1,100}$'),
 track text not null check (track in ('unity','unreal','godot','web')),
 language text not null check (language in ('csharp','cpp','blueprint','gdscript','javascript')),
 title text not null,
 instructions text not null,
 position integer not null default 0,
 pro boolean not null default false,
 starter text not null,
 solution text not null,
 tests jsonb not null check (jsonb_typeof(tests)='array' and jsonb_array_length(tests) between 1 and 16),
 hints jsonb not null check (jsonb_typeof(hints)='array' and jsonb_array_length(hints)<=8)
);

create table public.knowledge_questions (
 id text primary key check (id ~ '^[a-z0-9-]{1,140}$'),
 lesson_id text references public.lessons(id) on delete cascade,
 lab_id text references public.lab_exercises(id) on delete cascade,
 scope text not null check (scope in ('step','final','lab')),
 step_index integer check (step_index>=0),
 position integer not null default 0,
 topic text not null,
 question_type text not null check(question_type in ('multiple','boolean','code','order','bug')),
 prompt text not null,
 options jsonb not null check(jsonb_typeof(options)='array'),
 answer jsonb not null check(jsonb_typeof(answer) in ('array','string')),
 explanation text not null,
 check ((scope='lab' and lab_id is not null and lesson_id is null and step_index is null)
 or (scope='step' and lesson_id is not null and lab_id is null and step_index is not null)
 or (scope='final' and lesson_id is not null and lab_id is null and step_index is null))
);
create index knowledge_lesson on public.knowledge_questions(lesson_id,scope,step_index,position);
create index knowledge_lab on public.knowledge_questions(lab_id,position);
create table public.knowledge_attempts (
 user_id uuid not null references public.profiles(id) on delete cascade,
 id uuid not null,
 question_id text not null references public.knowledge_questions(id) on delete cascade,
 correct boolean not null,
 first_try boolean not null,
 xp integer not null default 0,
 gems integer not null default 0,
 created_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index attempts_question on public.knowledge_attempts(user_id,question_id,created_at);
create table public.lab_attempts (
 user_id uuid not null references public.profiles(id) on delete cascade,
 id uuid not null,
 exercise_id text not null references public.lab_exercises(id) on delete cascade,
 passed boolean not null,
 created_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index lab_attempts_exercise on public.lab_attempts(user_id,exercise_id);
create table public.code_snippets (
 user_id uuid not null references public.profiles(id) on delete cascade,
 id uuid not null,
 title text not null check(char_length(title) between 1 and 100),
 exercise_id text references public.lab_exercises(id) on delete set null,
 language text not null,
 code text not null check(char_length(code)<=30000),
 updated_at timestamptz not null default now(),
 primary key(user_id,id)
);
create table public.lab_hint_claims (
 user_id uuid not null references public.profiles(id) on delete cascade,
 exercise_id text not null references public.lab_exercises(id) on delete cascade,
 hint_index integer not null,
 primary key(user_id,exercise_id,hint_index)
);

alter table public.lab_exercises enable row level security;
alter table public.knowledge_questions enable row level security;
alter table public.knowledge_attempts enable row level security;
alter table public.lab_attempts enable row level security;
alter table public.code_snippets enable row level security;
alter table public.lab_hint_claims enable row level security;
revoke all on public.lab_exercises,public.knowledge_questions,public.knowledge_attempts,public.lab_attempts,public.code_snippets,public.lab_hint_claims from anon,authenticated;
grant select,insert,update,delete on public.lab_exercises,public.knowledge_questions,public.code_snippets to authenticated;
grant select on public.knowledge_attempts,public.lab_attempts,public.lab_hint_claims to authenticated;
create policy admin_lab_exercises on public.lab_exercises for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_knowledge_questions on public.knowledge_questions for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy own_knowledge_attempts on public.knowledge_attempts for select to authenticated using (user_id=(select auth.uid()));
create policy own_lab_attempts on public.lab_attempts for select to authenticated using (user_id=(select auth.uid()));
create policy own_hint_claims on public.lab_hint_claims for select to authenticated using (user_id=(select auth.uid()));
create policy own_snippets on public.code_snippets for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

create function public.lab_catalog() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(e)-'starter'-'solution'-'tests'-'hints' order by e.track,e.position,e.id),'[]'::jsonb)
 from public.lab_exercises e
$$;
create function public.lab_exercise(exercise_key text) returns jsonb
language sql stable security definer set search_path='' as $$
 select to_jsonb(e)-'solution'-'hints' || jsonb_build_object('hint_count',jsonb_array_length(e.hints))
 from public.lab_exercises e where e.id=exercise_key and (not e.pro or public.has_pro())
$$;
create function public.course_questions(lesson_key text default null, lab_key text default null) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((to_jsonb(q)-'answer'-'explanation') ||
  case when auth.uid() is null then jsonb_build_object('answer',q.answer,'explanation',q.explanation) else '{}'::jsonb end
  order by q.scope,q.step_index,q.position,q.id),'[]'::jsonb)
 from public.knowledge_questions q
 where (q.lesson_id=lesson_key and public.lesson_content(lesson_key) is not null)
 or (q.lab_id=lab_key and public.lab_exercise(lab_key) is not null)
$$;
create function public.knowledge_result(lesson_key text default null, lab_key text default null) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('question_id',q.id,'correct',result.correct,'attempts',result.attempts)
 order by q.position,q.id),'[]'::jsonb)
 from public.knowledge_questions q cross join lateral (
  select bool_or(a.correct) as correct,count(*)::integer as attempts
  from public.knowledge_attempts a where a.user_id=auth.uid() and a.question_id=q.id
 ) result
 where result.attempts>0 and ((q.lesson_id=lesson_key and public.lesson_content(lesson_key) is not null)
 or (q.lab_id=lab_key and public.lab_exercise(lab_key) is not null))
$$;

create function public.submit_knowledge(check_key text, response jsonb, receipt uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 learner uuid := auth.uid();
 question public.knowledge_questions%rowtype;
 attempt public.knowledge_attempts%rowtype;
 hit boolean;
 previously_correct boolean;
 first_answer boolean;
 quiz_length integer;
 quiz_passed integer;
 steps_total integer;
begin
 if learner is null then raise exception 'Sign in required'; end if;
 if response is null or octet_length(response::text)>16000 then raise exception 'Invalid answer'; end if;
 perform 1 from public.profiles where id=learner for update;
 select * into question from public.knowledge_questions where id=check_key;
 if not found or (question.lesson_id is not null and public.lesson_content(question.lesson_id) is null)
 or (question.lab_id is not null and public.lab_exercise(question.lab_id) is null) then raise exception 'Question unavailable'; end if;
 select * into attempt from public.knowledge_attempts where user_id=learner and id=receipt;
 if found then
  if attempt.question_id<>check_key then raise exception 'Attempt ID already used'; end if;
  return jsonb_build_object('correct',attempt.correct,'explanation',question.explanation,'xp',attempt.xp,'gems',attempt.gems);
 end if;
 if question.scope='lab' and not exists(select 1 from public.lab_attempts where user_id=learner and exercise_id=question.lab_id and passed) then
  raise exception 'Pass the code checks before answering';
 end if;
 if question.lesson_id is not null then
  select jsonb_array_length(steps) into steps_total from public.lessons where id=question.lesson_id;
  if question.scope='step' and (question.step_index>=steps_total or
     (select count(*) from public.progress where user_id=learner and lesson=question.lesson_id and kind='step' and index<question.step_index)<>question.step_index) then
   raise exception 'Complete the previous steps first';
  elsif question.scope='final' and
     (select count(*) from public.progress where user_id=learner and lesson=question.lesson_id and kind='step' and index<steps_total)<>steps_total then
   raise exception 'Complete every step before the final quiz';
  end if;
 end if;
 select coalesce(bool_or(correct),false),count(*)=0 into previously_correct,first_answer
 from public.knowledge_attempts where user_id=learner and question_id=check_key;
 hit:=case when question.question_type='code' and jsonb_typeof(response)='string'
  then regexp_replace(btrim(response #>> '{}'),'\s+',' ','g')=regexp_replace(btrim(question.answer #>> '{}'),'\s+',' ','g')
  else response=question.answer end;
 insert into public.knowledge_attempts(user_id,id,question_id,correct,first_try,xp,gems)
 values(learner,receipt,check_key,hit,first_answer,case when hit and not previously_correct then 10 else 0 end,
        case when hit and first_answer then 2 else 0 end) returning * into attempt;
 if attempt.xp>0 or attempt.gems>0 then
  insert into public.reward_wallet(user_id,xp,gems) values(learner,attempt.xp,attempt.gems)
  on conflict(user_id) do update set xp=public.reward_wallet.xp+excluded.xp,gems=public.reward_wallet.gems+excluded.gems;
 end if;

 perform set_config('app.check_submit','true',true);
 if hit and question.scope='step' and not exists (
  select 1 from public.knowledge_questions sibling where sibling.lesson_id=question.lesson_id and sibling.scope='step'
   and sibling.step_index=question.step_index and not exists (
   select 1 from public.knowledge_attempts a where a.user_id=learner and a.question_id=sibling.id and a.correct)
 ) then
  insert into public.progress(user_id,lesson,kind,index) values(learner,question.lesson_id,'step',question.step_index) on conflict do nothing;
 elsif question.scope='final' then
  select count(*),count(*) filter(where exists(
   select 1 from public.knowledge_attempts a where a.user_id=learner and a.question_id=q.id and a.correct
  )) into quiz_length,quiz_passed
  from public.knowledge_questions q where q.lesson_id=question.lesson_id and q.scope='final';
  if quiz_length between 3 and 5 and quiz_passed*100>=quiz_length*70 then
   insert into public.progress(user_id,lesson,kind,index) values
    (learner,question.lesson_id,'quiz',0),(learner,question.lesson_id,'complete',0) on conflict do nothing;
  end if;
 end if;
 return jsonb_build_object('correct',attempt.correct,'explanation',question.explanation,'xp',attempt.xp,'gems',attempt.gems);
end $$;

create function public.guard_checked_progress() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if current_setting('app.check_submit',true)='true' or current_setting('app.importing_guest',true)='true'
 or exists(select 1 from public.progress where user_id=new.user_id and lesson=new.lesson and kind=new.kind and index=new.index) then
  return new;
 end if;
 if exists(select 1 from public.knowledge_questions where lesson_id=new.lesson
  and (new.kind<>'step' or (scope='step' and step_index=new.index))) then
  raise exception 'Answer the knowledge check before recording progress';
 end if;
 return new;
end $$;
create trigger require_knowledge_check before insert on public.progress for each row execute function public.guard_checked_progress();

create function public.review_knowledge() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(review) order by review.correct,review.path,review.topic,review.question_id),'[]'::jsonb)
 from (
  select q.id question_id,q.lesson_id,q.lab_id,q.topic,q.prompt,p.title path,
   bool_or(a.correct and a.first_try) first_try_correct,bool_or(a.correct) correct,
   count(*)::integer attempts
  from public.knowledge_attempts a join public.knowledge_questions q on q.id=a.question_id
   left join public.lessons l on l.id=q.lesson_id left join public.paths p on p.id=l.path_id
  where a.user_id=auth.uid()
  group by q.id,p.title
 ) review
$$;

create function public.finish_lab(exercise_key text, source_code text, receipt uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare learner uuid:=auth.uid(); exercise public.lab_exercises%rowtype; passed boolean; result jsonb;
begin
 if learner is null or public.lab_exercise(exercise_key) is null then raise exception 'Exercise unavailable'; end if;
 if source_code is null or char_length(source_code)>30000 then raise exception 'Invalid script length'; end if;
 perform 1 from public.profiles where id=learner for update;
 select * into strict exercise from public.lab_exercises where id=exercise_key;
 select jsonb_agg(jsonb_build_object('label',rule->>'label','passed',position(rule->>'token' in source_code)>0))
 into result from jsonb_array_elements(exercise.tests) rule;
 passed:=not exists(select 1 from jsonb_array_elements(result) r where not ((r->>'passed')::boolean));
 insert into public.lab_attempts(user_id,id,exercise_id,passed) values(learner,receipt,exercise_key,passed) on conflict do nothing;
 return result;
end $$;
create function public.lab_solution(exercise_key text) returns text
language sql stable security definer set search_path='' as $$
 select e.solution from public.lab_exercises e where e.id=exercise_key and public.lab_exercise(exercise_key) is not null
 and (select count(*) from public.lab_attempts where user_id=auth.uid() and exercise_id=exercise_key)>=3
$$;
create function public.purchase_lab_hint(exercise_key text, hint_number integer) returns text
language plpgsql security definer set search_path='' as $$
declare learner uuid:=auth.uid(); tip text; debited integer;
begin
 if learner is null or hint_number is null or hint_number<0 or public.lab_exercise(exercise_key) is null then raise exception 'Hint unavailable'; end if;
 perform 1 from public.profiles where id=learner for update;
 select hints->>hint_number into tip from public.lab_exercises where id=exercise_key;
 if tip is null then raise exception 'Hint unavailable'; end if;
 if not exists(select 1 from public.lab_hint_claims where user_id=learner and exercise_id=exercise_key and hint_index=hint_number) then
  update public.reward_wallet set gems=gems-5 where user_id=learner and gems>=5;
  get diagnostics debited=row_count;
  if debited=0 then raise exception 'You need 5 gems for this hint'; end if;
  insert into public.lab_hint_claims values(learner,exercise_key,hint_number);
 end if;
 return tip;
end $$;

revoke all on function public.lab_catalog(),public.lab_exercise(text),public.course_questions(text,text),public.knowledge_result(text,text),
 public.submit_knowledge(text,jsonb,uuid),public.guard_checked_progress(),public.review_knowledge(),public.finish_lab(text,text,uuid),
 public.lab_solution(text),public.purchase_lab_hint(text,integer) from public;
grant execute on function public.lab_catalog(),public.lab_exercise(text),public.course_questions(text,text) to anon,authenticated;
grant execute on function public.knowledge_result(text,text),public.submit_knowledge(text,jsonb,uuid),public.review_knowledge(),
 public.finish_lab(text,text,uuid),public.lab_solution(text),public.purchase_lab_hint(text,integer) to authenticated;
create trigger refresh_check_content after insert or update or delete on public.knowledge_questions for each statement execute function public.refresh_catalog_revision();
create trigger refresh_lab_content after insert or update or delete on public.lab_exercises for each statement execute function public.refresh_catalog_revision();


create or replace function public.import_guest(activities jsonb, last_lesson text default null) returns integer
language plpgsql security definer set search_path='' as $$
declare
 learner uuid := auth.uid();
 entry record;
 imported integer := 0;
begin
 if learner is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(activities) is distinct from 'array' or jsonb_array_length(activities)>1000 then raise exception 'Invalid import'; end if;
 perform 1 from public.profiles where id=learner for update;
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
 if last_lesson is not null and public.lesson_content(last_lesson) is not null then
   insert into public.account_state(user_id,last_lesson) values (learner,last_lesson)
   on conflict(user_id) do update set last_lesson=excluded.last_lesson where account_state.last_lesson is null;
 end if;
 insert into public.account_state(user_id,guest_imported_at) values (learner,now())
 on conflict(user_id) do update set guest_imported_at=excluded.guest_imported_at;
 return imported;
end $$;

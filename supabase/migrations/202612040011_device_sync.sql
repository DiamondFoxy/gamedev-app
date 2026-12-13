alter table public.account_state
  add column last_step integer not null default 0 check (last_step >= 0),
  add column resume_at timestamptz not null default '-infinity';
alter table public.code_snippets add column deleted_at timestamptz;

create function public.sync_resume(lesson_key text, step_number integer, changed_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 item:=public.lesson_content(lesson_key);
 if item is null or step_number is null or step_number<0 or
   step_number>=jsonb_array_length(item->'steps') or changed_at is null
 then raise exception 'Invalid lesson position'; end if;
 insert into public.account_state(user_id,last_lesson,last_step,resume_at)
 values(auth.uid(),lesson_key,step_number,least(changed_at,now()+interval '1 minute'))
 on conflict(user_id) do update
 set last_lesson=excluded.last_lesson,last_step=excluded.last_step,resume_at=excluded.resume_at
 where account_state.resume_at<excluded.resume_at;
end $$;

create function public.sync_snippet(snippet jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare stamp timestamptz;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 stamp:=least((snippet->>'updated_at')::timestamptz,now()+interval '1 minute');
 insert into public.code_snippets(user_id,id,title,exercise_id,language,code,updated_at,deleted_at)
 values(auth.uid(),(snippet->>'id')::uuid,snippet->>'title',
   (select id from public.lab_exercises where id=snippet->>'exercise_id'),
   snippet->>'language',snippet->>'code',stamp,
   case when snippet->>'deleted_at' is not null then stamp end)
 on conflict(user_id,id) do update set title=excluded.title,exercise_id=excluded.exercise_id,
  language=excluded.language,code=excluded.code,updated_at=excluded.updated_at,deleted_at=excluded.deleted_at
 where code_snippets.updated_at<excluded.updated_at;
end $$;

revoke all on function public.sync_resume(text,integer,timestamptz),public.sync_snippet(jsonb) from public;
grant execute on function public.sync_resume(text,integer,timestamptz),public.sync_snippet(jsonb) to authenticated;


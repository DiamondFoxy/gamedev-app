create table public.editor_drafts(
  editor uuid not null references public.profiles(id) on delete cascade,
  scope text not null,
  item text not null,
  patch jsonb not null check (jsonb_typeof(patch)='object'),
  primary key(editor,scope,item)
);
create table public.editor_history(
  id bigint generated always as identity primary key,
  editor uuid references public.profiles(id) on delete set null,
  published_at timestamptz not null default now(),
  changes jsonb not null
);
alter table public.editor_drafts enable row level security;
alter table public.editor_history enable row level security;
revoke all on public.editor_drafts,public.editor_history from anon,authenticated;
grant select,insert,update,delete on public.editor_drafts to authenticated;
grant select on public.editor_history to authenticated;
create policy own_editor_drafts on public.editor_drafts for all to authenticated
 using (editor=(select auth.uid()) and (select public.is_admin()))
 with check (editor=(select auth.uid()) and (select public.is_admin()));
create policy admin_editor_history on public.editor_history for select to authenticated using ((select public.is_admin()));

create function public.editor_apply(target text, item_key text, patch jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare before_value jsonb;
declare allowed text[];
declare field text;
declare previous jsonb:='{}';
declare step_path text[];
begin
 case target
 when 'branding' then allowed:=array['name','tagline','hero','logo','icon'];
 when 'app' then allowed:=array['announcement','maintenance','navigation','androidRelease','minimumVersion'];
 when 'pricing' then allowed:=array['monthly','yearly','currency'];
 when 'rewards' then allowed:=array['rules'];
 when 'paths' then allowed:=array['title','description','cover'];
 when 'glossary' then allowed:=array['term','definition','image'];
 when 'lessons' then allowed:=array['title'];
 when 'knowledge_questions' then allowed:=array['prompt','explanation','topic'];
 when 'lab_exercises' then allowed:=array['title','instructions'];
 else raise exception 'Unknown editor scope';
 end case;
 if jsonb_typeof(patch) is distinct from 'object' then raise exception 'Invalid editor patch'; end if;
 if target in ('branding','app','pricing','rewards') and item_key=target then
   select value into before_value from public.app_settings where id=item_key for update;
 elsif target in ('paths','glossary','lessons','knowledge_questions','lab_exercises') then
   execute format('select to_jsonb(row) from public.%I row where id=$1 for update',target) into before_value using item_key;
 end if;
 if before_value is null then raise exception 'Editing target no longer exists'; end if;
 for field in select jsonb_object_keys(patch) loop
   if target='lessons' and field ~ '^steps/[0-9]{1,3}/(title|text|image|code)$' then
     step_path:=string_to_array(substr(field,7),'/');
     if before_value->'steps'#>step_path is null then raise exception 'Lesson step no longer exists'; end if;
     previous:=previous || jsonb_build_object(field,before_value->'steps'#>step_path);
     update public.lessons set steps=jsonb_set(steps,step_path,patch->field,false) where id=item_key;
     continue;
   end if;
   if not field=any(allowed) then raise exception 'Unknown editor field'; end if;
   if target='pricing' and field in ('monthly','yearly') and
    ((jsonb_typeof(patch->field) is distinct from 'number') or (patch->>field)::numeric<0)
    then raise exception 'Price must be a nonnegative amount'; end if;
   previous:=previous || jsonb_build_object(field,before_value->field);
   if target in ('paths','glossary','lessons','knowledge_questions','lab_exercises') then
     execute format('update public.%I set %I=$1 where id=$2',target,field) using patch->>field,item_key;
   end if;
 end loop;
 if target in ('branding','app','pricing','rewards') then
   update public.app_settings set value=(value || patch) where id=item_key;
 end if;
 return previous;
end $$;

create function public.publish_editor()
returns bigint language plpgsql security definer set search_path='' as $$
declare entry record;
declare changes jsonb:='[]';
declare previous jsonb;
declare revision bigint;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 perform pg_advisory_xact_lock(712012);
 for entry in select * from public.editor_drafts where editor=auth.uid() order by scope,item for update
 loop
   previous:=public.editor_apply(entry.scope,entry.item,entry.patch);
   changes:=changes || jsonb_build_array(jsonb_build_object('scope',entry.scope,'item',entry.item,'before',previous,'after',entry.patch));
 end loop;
 if changes='[]' then raise exception 'There are no draft changes'; end if;
 insert into public.editor_history(editor,changes) values(auth.uid(),changes) returning id into revision;
 delete from public.editor_drafts where editor=auth.uid();
 update public.public_revision set changed_at=clock_timestamp() where id=1;
 return revision;
end $$;

create function public.restore_editor(revision bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare entry jsonb;
declare saved jsonb;
declare previous jsonb;
declare changes jsonb:='[]';
declare restored bigint;
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 perform pg_advisory_xact_lock(712012);
 select h.changes into saved from public.editor_history h where id=revision;
 if saved is null then raise exception 'Version not found'; end if;
 for entry in select * from jsonb_array_elements(saved) loop
   previous:=public.editor_apply(entry->>'scope',entry->>'item',entry->'before');
   changes:=changes || jsonb_build_array(jsonb_build_object('scope',entry->>'scope','item',entry->>'item','before',previous,'after',entry->'before'));
 end loop;
 insert into public.editor_history(editor,changes) values(auth.uid(),changes) returning id into restored;
 update public.public_revision set changed_at=clock_timestamp() where id=1;
 return restored;
end $$;

revoke all on function public.editor_apply(text,text,jsonb),public.publish_editor(),public.restore_editor(bigint) from public;
grant execute on function public.publish_editor(),public.restore_editor(bigint) to authenticated;

create function public.stage_editor_edit(target text, item_key text, field_key text, field_value jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if char_length(target)>40 or char_length(item_key)>140 or char_length(field_key)>100
   or octet_length(field_value::text)>100000 then raise exception 'Draft field is too large'; end if;
 insert into public.editor_drafts(editor,scope,item,patch)
 values(auth.uid(),target,item_key,jsonb_build_object(field_key,field_value))
 on conflict(editor,scope,item) do update set patch=editor_drafts.patch || excluded.patch;
end $$;
revoke all on function public.stage_editor_edit(text,text,text,jsonb) from public;
grant execute on function public.stage_editor_edit(text,text,text,jsonb) to authenticated;

create table public.billing_customers (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 stripe_customer text not null unique
);
create table public.billing_events (
 provider text not null, event_id text not null, observed_at timestamptz not null,
 amount_minor bigint, currency text,
 primary key(provider,event_id)
);
alter table public.billing_customers enable row level security;
alter table public.billing_events enable row level security;
revoke all on public.billing_customers,public.billing_events from anon,authenticated;
alter table public.entitlements add column observed_at timestamptz not null default '-infinity';

create function public.apply_billing_event(
 source text,event_key text,moment timestamptz,learner uuid,subscription text,
 expiration timestamptz,enabled boolean,amount bigint default null,currency_code text default null
) returns void language plpgsql security definer set search_path='' as $$
declare inserted integer;
begin
 if source not in ('stripe','revenuecat') then raise exception 'Unsupported billing provider'; end if;
 insert into public.billing_events(provider,event_id,observed_at,amount_minor,currency)
 values(source,event_key,moment,amount,currency_code) on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=0 or subscription is null then return; end if;
 insert into public.entitlements(user_id,provider,reference,active,expires_at,observed_at)
 values(learner,source,subscription,enabled,expiration,moment)
 on conflict(provider,reference) do update set
  active=excluded.active,expires_at=excluded.expires_at,observed_at=excluded.observed_at,updated_at=now()
 where public.entitlements.user_id=excluded.user_id and public.entitlements.observed_at<=excluded.observed_at;
end $$;
revoke all on function public.apply_billing_event(text,text,timestamptz,uuid,text,timestamptz,boolean,bigint,text) from public,anon,authenticated;
grant execute on function public.apply_billing_event(text,text,timestamptz,uuid,text,timestamptz,boolean,bigint,text) to service_role;

create function public.certificate_details(path_key text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.has_pro() then raise exception 'Pro access required'; end if;
 select jsonb_build_object('path',p.title,'name',coalesce(nullif(a.display_name,''),a.email),
  'date',max(progress.created_at)::date) into result
 from public.paths p join public.lessons l on l.path_id=p.id
 join public.profiles a on a.id=auth.uid()
 left join public.progress on progress.lesson=l.id and progress.user_id=a.id and progress.kind='complete'
 where p.id=path_key group by p.title,a.display_name,a.email
 having count(*)=count(progress.lesson);
 if result is null then raise exception 'Complete every lesson in the path first'; end if;
 return result;
end $$;
revoke all on function public.certificate_details(text) from public;
grant execute on function public.certificate_details(text) to authenticated;


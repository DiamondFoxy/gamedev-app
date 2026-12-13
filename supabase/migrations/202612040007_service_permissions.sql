grant select on public.profiles,public.progress,public.billing_events to service_role;
grant update on public.profiles to service_role;
grant select,insert,update on public.billing_customers to service_role;
grant select,delete on public.glossary to service_role;

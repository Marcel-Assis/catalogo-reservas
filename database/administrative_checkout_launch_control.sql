begin;
create table public.checkout_control(id integer primary key check(id=1),enabled boolean not null default false,tested_at timestamptz);
insert into public.checkout_control(id) values(1);
alter table public.checkout_control enable row level security;
revoke all on public.checkout_control from public,anon,authenticated;
grant select,update on public.checkout_control to service_role;
create function public.checkout_launch_status()
returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('enabled',c.enabled,'tested',c.tested_at is not null,'whatsapp',coalesce((select whatsapp ~ '^55[0-9]{10,11}$' from public.store_settings where id=1),false),'products',exists(select 1 from public.products where active and available>0 and cardinality(image_paths)>0)) from public.checkout_control c where c.id=1
$$;
create function public.record_checkout_test()
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not public.checkout_self_test() then return false; end if;
 update public.checkout_control set tested_at=now() where id=1;
 return true;
end $$;
create function public.set_checkout_enabled(p_enabled boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s jsonb;
begin
 if p_enabled is null then raise exception 'INVALID_STATE'; end if;
 perform id from public.checkout_control where id=1 for update;
 s:=public.checkout_launch_status();
 if p_enabled and (not (s->>'tested')::boolean or not (s->>'whatsapp')::boolean or not (s->>'products')::boolean) then raise exception 'LAUNCH_REQUIREMENTS'; end if;
 update public.checkout_control set enabled=p_enabled where id=1;
 return public.checkout_launch_status();
end $$;
create function public.create_public_reservation(p_request_id uuid,p_name text,p_phone text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare is_enabled boolean;
begin
 select enabled into is_enabled from public.checkout_control where id=1 for share;
 if is_enabled is distinct from true and not exists(select 1 from public.reservations where request_id=p_request_id) then raise exception 'CHECKOUT_PAUSED';end if;
 return public.create_customer_reservation(p_request_id,p_name,p_phone,p_items);
end $$;
revoke execute on function public.checkout_launch_status(),public.record_checkout_test(),public.set_checkout_enabled(boolean),public.create_public_reservation(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.checkout_launch_status(),public.record_checkout_test(),public.set_checkout_enabled(boolean),public.create_public_reservation(uuid,text,text,jsonb) to service_role;
commit;
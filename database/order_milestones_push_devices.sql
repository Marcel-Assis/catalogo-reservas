begin;
alter table public.reservations add column paid_at timestamptz, add column delivered_at timestamptz;
create function store_private.admin_order_milestone(p_id uuid,p_action text)
returns text language plpgsql security definer set search_path='' as $$
declare o record;
begin
 if (select auth.uid()) is null or not exists(select 1 from public.store_admins where user_id=(select auth.uid())) then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 if p_action is null or p_action not in ('paid','delivered') then raise exception 'INVALID_ACTION';end if;
 select status,paid_at,delivered_at into o from public.reservations where id=p_id for update;
 if not found then raise exception 'NOT_FOUND';end if;
 if o.status='cancelled' then raise exception 'ORDER_CANCELLED';end if;
 if o.status='reserved' then perform public.finish_reservation(p_id,'sold');end if;
 if p_action='paid' then update public.reservations set paid_at=coalesce(paid_at,now()) where id=p_id;
 else update public.reservations set delivered_at=coalesce(delivered_at,now()) where id=p_id;end if;
 return p_action;
end $$;
revoke all on function store_private.admin_order_milestone(uuid,text) from public,anon,authenticated;
grant execute on function store_private.admin_order_milestone(uuid,text) to authenticated;
create function public.admin_order_milestone(p_id uuid,p_action text)
returns text language sql security invoker set search_path='' as $$select store_private.admin_order_milestone(p_id,p_action)$$;
revoke execute on function public.admin_order_milestone(uuid,text) from public,anon,authenticated;
grant execute on function public.admin_order_milestone(uuid,text) to authenticated;
create table public.order_push_devices(
 endpoint text primary key check(length(endpoint)<=2048),
 user_id uuid not null references public.store_admins(user_id) on delete cascade,
 p256dh text not null check(length(p256dh)<=100),
 auth text not null check(length(auth)<=32),
 created_at timestamptz not null default now()
);
alter table public.order_push_devices enable row level security;
revoke all on public.order_push_devices from public,anon,authenticated;
grant select,insert,update,delete on public.order_push_devices to service_role;
create table public.order_push_dispatch(
 reservation_id uuid not null references public.reservations(id) on delete cascade,
 endpoint text not null references public.order_push_devices(endpoint) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(reservation_id,endpoint)
);
alter table public.order_push_dispatch enable row level security;
revoke all on public.order_push_dispatch from public,anon,authenticated;
grant select,insert,delete on public.order_push_dispatch to service_role;
commit;
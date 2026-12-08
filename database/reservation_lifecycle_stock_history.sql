begin;
alter table public.store_settings add column reservation_hours integer not null default 24 check(reservation_hours between 1 and 168);
grant update(reservation_hours) on public.store_settings to authenticated;
grant select on public.store_settings to service_role;
alter table public.reservations add column expires_at timestamptz not null default (now()+interval '24 hours'),
 add column closed_at timestamptz,
 add column close_reason text check(close_reason in ('sold','cancelled','expired'));
create index reservations_expiry_idx on public.reservations(expires_at) where status='reserved';
create index reservations_phone_created_idx on public.reservations(customer_phone,created_at);
create table public.stock_operations (
 request_id uuid primary key,
 product_id uuid not null references public.products(id),
 product_name text not null,
 kind text not null check(kind in ('adjustment','manual_sale')),
 delta integer not null check(delta<>0),
 price_cents integer check(price_cents>=0),
 available_after integer not null check(available_after>=0),
 created_at timestamptz not null default now(),
 check((kind='manual_sale' and delta<0 and price_cents is not null) or (kind='adjustment' and price_cents is null))
);
create index stock_operations_product_idx on public.stock_operations(product_id,created_at desc);
alter table public.stock_operations enable row level security;
revoke all on public.stock_operations from public,anon,authenticated;
grant select on public.stock_operations to authenticated;
grant select,insert on public.stock_operations to service_role;
create policy admin_stock_history on public.stock_operations for select to authenticated using(exists(select 1 from public.store_admins where user_id=(select auth.uid())));

create function public.create_customer_reservation(p_request_id uuid,p_name text,p_phone text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare rid uuid; units integer; hours integer;
begin
 if p_request_id is null or p_name is null or char_length(trim(p_name)) not between 1 and 100 or p_phone is null or p_phone !~ '^[0-9]{10,15}$' then raise exception 'INVALID_CUSTOMER'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'INVALID_ITEMS'; end if;
 if jsonb_array_length(p_items) not between 1 and 10 then raise exception 'INVALID_ITEMS'; end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer) where product_id is null or quantity is null or quantity not between 1 and 20) then raise exception 'INVALID_ITEMS'; end if;
 select sum(quantity) into units from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer);
 if units>20 then raise exception 'ORDER_LIMIT'; end if;
 perform pg_advisory_xact_lock(hashtextextended('reservation-phone:'||p_phone,0));
 if exists(select 1 from public.reservations where request_id=p_request_id) then
  return public.reserve_stock(p_request_id,p_name,p_phone,p_items);
 end if;
 if (select count(*) from public.reservations where customer_phone=p_phone and created_at>now()-interval '1 hour')>=3
 or (select count(*) from public.reservations where customer_phone=p_phone and status='reserved')>=3
 or (select coalesce(sum(i.quantity),0) from public.reservations r join public.reservation_items i on i.reservation_id=r.id where r.customer_phone=p_phone and r.status='reserved')+units>30
 then raise exception 'RESERVATION_LIMIT'; end if;
 select reservation_hours into strict hours from public.store_settings where id=1;
 rid:=public.reserve_stock(p_request_id,p_name,p_phone,p_items);
 update public.reservations set expires_at=now()+make_interval(hours=>hours) where id=rid;
 return rid;
end $$;

create or replace function public.finish_reservation(p_reservation_id uuid,p_status text)
returns text language plpgsql security invoker set search_path='' as $$
declare current_status text; deadline timestamptz; item record;
begin
 if p_status is null or p_status not in ('sold','cancelled') then raise exception 'INVALID_STATUS'; end if;
 select status,expires_at into current_status,deadline from public.reservations where id=p_reservation_id for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 if current_status=p_status then return current_status; end if;
 if current_status<>'reserved' then raise exception 'INVALID_TRANSITION'; end if;
 if p_status='sold' and deadline<=now() then raise exception 'RESERVATION_EXPIRED'; end if;
 if p_status='cancelled' then
  for item in select product_id,quantity from public.reservation_items where reservation_id=p_reservation_id order by product_id loop
   update public.products set available=available+item.quantity where id=item.product_id;
  end loop;
 end if;
 update public.reservations set status=p_status,closed_at=now(),close_reason=p_status where id=p_reservation_id;
 return p_status;
end $$;

create function public.expire_reservation(p_reservation_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare current_status text; deadline timestamptz;
begin
 select status,expires_at into current_status,deadline from public.reservations where id=p_reservation_id for update;
 if not found or current_status<>'reserved' or deadline>now() then return false; end if;
 perform public.finish_reservation(p_reservation_id,'cancelled');
 update public.reservations set close_reason='expired' where id=p_reservation_id;
 return true;
end $$;

create function public.record_stock_operation(p_request_id uuid,p_product_id uuid,p_kind text,p_delta integer)
returns integer language plpgsql security invoker set search_path='' as $$
declare previous record; prod record; remaining integer;
begin
 if p_request_id is null or p_product_id is null or p_kind is null or p_kind not in ('adjustment','manual_sale') or p_delta is null or p_delta=0 or p_delta not between -100000 and 100000 or (p_kind='manual_sale' and p_delta>=0) then raise exception 'INVALID_OPERATION'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stock-operation:'||p_request_id::text,0));
 select * into previous from public.stock_operations where request_id=p_request_id;
 if found then
  if previous.product_id<>p_product_id or previous.kind<>p_kind or previous.delta<>p_delta then raise exception 'REQUEST_MISMATCH'; end if;
  return previous.available_after;
 end if;
 select name,price_cents into prod from public.products where id=p_product_id for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 remaining:=public.adjust_stock(p_product_id,p_delta);
 insert into public.stock_operations(request_id,product_id,product_name,kind,delta,price_cents,available_after) values(p_request_id,p_product_id,prod.name,p_kind,p_delta,case when p_kind='manual_sale' then prod.price_cents else null end,remaining);
 return remaining;
end $$;
revoke execute on function public.create_customer_reservation(uuid,text,text,jsonb),public.expire_reservation(uuid),public.record_stock_operation(uuid,uuid,text,integer),public.finish_reservation(uuid,text) from public,anon,authenticated;
grant execute on function public.create_customer_reservation(uuid,text,text,jsonb),public.expire_reservation(uuid),public.record_stock_operation(uuid,uuid,text,integer),public.finish_reservation(uuid,text) to service_role;
commit;
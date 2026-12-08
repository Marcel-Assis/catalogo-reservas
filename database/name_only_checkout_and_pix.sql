begin;
alter table public.reservations alter column customer_phone drop not null;
alter table public.store_settings add column pix_key text not null default '' check(char_length(pix_key)<=140);
grant update(pix_key) on public.store_settings to authenticated;
create or replace function public.reserve_stock(p_request_id uuid,p_name text,p_phone text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare rid uuid; item record; prod record; existing record;
begin
 if p_request_id is null or p_name is null or char_length(trim(p_name)) not between 1 and 100 or (p_phone is not null and p_phone !~ '^[0-9]{10,15}$') then raise exception 'INVALID_CUSTOMER'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'INVALID_ITEMS'; end if;
 if jsonb_array_length(p_items) not between 1 and 30 then raise exception 'INVALID_ITEMS'; end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int) where product_id is null or quantity is null or quantity not between 1 and 100) then raise exception 'INVALID_ITEMS'; end if;
 if (select count(distinct product_id) from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int)) <> jsonb_array_length(p_items) then raise exception 'DUPLICATE_ITEMS'; end if;
 insert into public.reservations(request_id,customer_name,customer_phone) values(p_request_id,trim(p_name),p_phone) on conflict(request_id) do nothing returning id into rid;
 if rid is null then
  select id,customer_name,customer_phone into existing from public.reservations where request_id=p_request_id;
  if existing.customer_name<>trim(p_name) or (existing.customer_phone is distinct from p_phone) or
   (select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity) order by product_id) from public.reservation_items where reservation_id=existing.id) is distinct from
   (select jsonb_agg(jsonb_build_object('product_id',product_id,'quantity',quantity) order by product_id) from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int))
  then raise exception 'REQUEST_MISMATCH'; end if;
  return existing.id;
 end if;
 for item in select * from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int) order by product_id loop
  update public.products set available=available-item.quantity where id=item.product_id and active and available>=item.quantity returning name,price_cents into prod;
  if not found then raise exception 'INSUFFICIENT_STOCK'; end if;
  insert into public.reservation_items(reservation_id,product_id,product_name,quantity,price_cents) values(rid,item.product_id,prod.name,item.quantity,prod.price_cents);
 end loop;
 return rid;
end; $$;

create function public.create_named_reservation(p_request_id uuid,p_name text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare rid uuid; hours integer; existing_phone text; is_enabled boolean;
begin
 if p_request_id is null or p_name is null or char_length(trim(p_name)) not between 1 and 100 then raise exception 'INVALID_CUSTOMER';end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'INVALID_ITEMS';end if;
 if jsonb_array_length(p_items) not between 1 and 10 then raise exception 'INVALID_ITEMS';end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer) where product_id is null or quantity is null or quantity not between 1 and 20) then raise exception 'INVALID_ITEMS';end if;
 if (select sum(quantity) from jsonb_to_recordset(p_items) as x(product_id uuid,quantity integer))>20 then raise exception 'ORDER_LIMIT';end if;
 select enabled into is_enabled from public.checkout_control where id=1 for share;
 perform pg_advisory_xact_lock(hashtextextended('reservation-request:'||p_request_id::text,0));
 select customer_phone into existing_phone from public.reservations where request_id=p_request_id;
 if found then return public.reserve_stock(p_request_id,p_name,existing_phone,p_items);end if;
 if is_enabled is distinct from true then raise exception 'CHECKOUT_PAUSED';end if;
 select reservation_hours into strict hours from public.store_settings where id=1;
 rid:=public.reserve_stock(p_request_id,p_name,null,p_items);
 update public.reservations set expires_at=now()+make_interval(hours=>hours) where id=rid;
 return rid;
end $$;
revoke execute on function public.create_named_reservation(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_named_reservation(uuid,text,jsonb) to service_role;
commit;
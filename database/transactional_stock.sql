begin;
create function public.reserve_stock(p_request_id uuid,p_name text,p_phone text,p_items jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare rid uuid; item record; prod record; existing record;
begin
 if p_request_id is null or p_name is null or char_length(trim(p_name)) not between 1 and 100 or p_phone is null or p_phone !~ '^[0-9]{10,15}$' then raise exception 'INVALID_CUSTOMER'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'INVALID_ITEMS'; end if;
 if jsonb_array_length(p_items) not between 1 and 30 then raise exception 'INVALID_ITEMS'; end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int) where product_id is null or quantity is null or quantity not between 1 and 100) then raise exception 'INVALID_ITEMS'; end if;
 if (select count(distinct product_id) from jsonb_to_recordset(p_items) as x(product_id uuid,quantity int)) <> jsonb_array_length(p_items) then raise exception 'DUPLICATE_ITEMS'; end if;
 insert into public.reservations(request_id,customer_name,customer_phone) values(p_request_id,trim(p_name),p_phone) on conflict(request_id) do nothing returning id into rid;
 if rid is null then
  select id,customer_name,customer_phone into existing from public.reservations where request_id=p_request_id;
  if existing.customer_name<>trim(p_name) or existing.customer_phone<>p_phone or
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
create function public.finish_reservation(p_reservation_id uuid,p_status text)
returns text language plpgsql security invoker set search_path='' as $$
declare current_status text; item record;
begin
 if p_status is null or p_status not in ('sold','cancelled') then raise exception 'INVALID_STATUS'; end if;
 select status into current_status from public.reservations where id=p_reservation_id for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 if current_status=p_status then return current_status; end if;
 if current_status<>'reserved' then raise exception 'INVALID_TRANSITION'; end if;
 if p_status='cancelled' then
  for item in select product_id,quantity from public.reservation_items where reservation_id=p_reservation_id order by product_id loop
   update public.products set available=available+item.quantity where id=item.product_id;
  end loop;
 end if;
 update public.reservations set status=p_status where id=p_reservation_id;
 return p_status;
end; $$;
create function public.adjust_stock(p_product_id uuid,p_delta integer)
returns integer language plpgsql security invoker set search_path='' as $$
declare remaining integer;
begin
 if p_delta is null or p_delta=0 or p_delta not between -100000 and 100000 then raise exception 'INVALID_DELTA'; end if;
 update public.products set available=available+p_delta where id=p_product_id and available::bigint+p_delta between 0 and 2147483647 returning available into remaining;
 if not found then raise exception 'INVALID_STOCK'; end if;
 return remaining;
end; $$;
revoke execute on function public.reserve_stock(uuid,text,text,jsonb), public.finish_reservation(uuid,text), public.adjust_stock(uuid,integer) from public,anon,authenticated;
grant execute on function public.reserve_stock(uuid,text,text,jsonb), public.finish_reservation(uuid,text), public.adjust_stock(uuid,integer) to service_role;
commit;
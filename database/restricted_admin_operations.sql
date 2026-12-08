begin;
create schema store_private;
revoke all on schema store_private from public,anon,authenticated;
grant usage on schema store_private to authenticated;

create function store_private.admin_stock(p_request_id uuid,p_product_id uuid,p_kind text,p_delta integer)
returns integer language plpgsql security definer set search_path='' as $$
begin
 if (select auth.uid()) is null or not exists(select 1 from public.store_admins where user_id=(select auth.uid())) then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 return public.record_stock_operation(p_request_id,p_product_id,p_kind,p_delta);
end $$;
create function store_private.admin_finish(p_reservation_id uuid,p_status text)
returns text language plpgsql security definer set search_path='' as $$
begin
 if (select auth.uid()) is null or not exists(select 1 from public.store_admins where user_id=(select auth.uid())) then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 return public.finish_reservation(p_reservation_id,p_status);
end $$;
revoke all on function store_private.admin_stock(uuid,uuid,text,integer),store_private.admin_finish(uuid,text) from public,anon,authenticated;
grant execute on function store_private.admin_stock(uuid,uuid,text,integer),store_private.admin_finish(uuid,text) to authenticated;
create function public.admin_stock_operation(p_request_id uuid,p_product_id uuid,p_kind text,p_delta integer)
returns integer language sql security invoker set search_path='' as $$select store_private.admin_stock(p_request_id,p_product_id,p_kind,p_delta)$$;
create function public.admin_finish_reservation(p_reservation_id uuid,p_status text)
returns text language sql security invoker set search_path='' as $$select store_private.admin_finish(p_reservation_id,p_status)$$;
revoke execute on function public.admin_stock_operation(uuid,uuid,text,integer),public.admin_finish_reservation(uuid,text) from public,anon,authenticated;
grant execute on function public.admin_stock_operation(uuid,uuid,text,integer),public.admin_finish_reservation(uuid,text) to authenticated;
commit;
begin;
alter table public.products add column deleted_at timestamptz;
alter table public.products add constraint products_deleted_not_active check(deleted_at is null or not active);
alter policy admin_update_products on public.products using(deleted_at is null and exists(select 1 from public.store_admins where user_id=(select auth.uid()))) with check(deleted_at is null and exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create function store_private.admin_delete_product(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if (select auth.uid()) is null or not exists(select 1 from public.store_admins where user_id=(select auth.uid())) then raise exception 'ADMIN_REQUIRED' using errcode='42501';end if;
 update public.products set active=false,deleted_at=coalesce(deleted_at,now()) where id=p_id;
 return found;
end $$;
revoke all on function store_private.admin_delete_product(uuid) from public,anon,authenticated;
grant execute on function store_private.admin_delete_product(uuid) to authenticated;
create function public.admin_delete_product(p_id uuid)
returns boolean language sql security invoker set search_path='' as $$select store_private.admin_delete_product(p_id)$$;
revoke all on function public.admin_delete_product(uuid) from public,anon,authenticated;
grant execute on function public.admin_delete_product(uuid) to authenticated;
create or replace function public.adjust_stock(p_product_id uuid,p_delta integer)
returns integer language plpgsql security invoker set search_path='' as $$
declare remaining integer;
begin
 if p_delta is null or p_delta=0 or p_delta not between -100000 and 100000 then raise exception 'INVALID_DELTA'; end if;
 update public.products set available=available+p_delta where id=p_product_id and deleted_at is null and available::bigint+p_delta between 0 and 2147483647 returning available into remaining;
 if not found then raise exception 'INVALID_STOCK'; end if;
 return remaining;
end; $$;
commit;
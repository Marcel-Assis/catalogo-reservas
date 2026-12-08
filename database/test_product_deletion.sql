begin;
insert into public.products(id,name,price_cents,available,active,image_paths) values('a0000000-0000-4000-8000-000000000081','TESTE EXCLUSAO',100,5,true,array['teste.jpg']);
select public.reserve_stock('a0000000-0000-4000-8000-000000000082','Teste interno',null,'[{"product_id":"a0000000-0000-4000-8000-000000000081","quantity":2}]');
select set_config('request.jwt.claim.sub',(select user_id::text from public.store_admins limit 1),true);
select set_config('request.jwt.claims',json_build_object('sub',(select user_id::text from public.store_admins limit 1),'role','authenticated')::text,true);
set local role authenticated;
do $$declare rid uuid;
begin
 if not public.admin_delete_product('a0000000-0000-4000-8000-000000000081') then raise exception 'delete failed';end if;
 if not public.admin_delete_product('a0000000-0000-4000-8000-000000000081') then raise exception 'retry failed';end if;
 if not exists(select 1 from public.products where id='a0000000-0000-4000-8000-000000000081' and deleted_at is not null and not active and available=3) then raise exception 'archive failed';end if;
 update public.products set active=true where id='a0000000-0000-4000-8000-000000000081';
 if found then raise exception 'reactivated';end if;
 select id into rid from public.reservations where request_id='a0000000-0000-4000-8000-000000000082';
 if not exists(select 1 from public.reservation_items where reservation_id=rid and product_name='TESTE EXCLUSAO' and quantity=2) then raise exception 'history lost';end if;
 perform public.admin_finish_reservation(rid,'cancelled');
 if not exists(select 1 from public.products where id='a0000000-0000-4000-8000-000000000081' and available=5 and not active and deleted_at is not null) then raise exception 'cancel restore failed';end if;
end $$;
reset role;
set local role anon;
do $$begin
 if exists(select 1 from public.products where id='a0000000-0000-4000-8000-000000000081') then raise exception 'public deleted product';end if;
 if has_function_privilege('anon','public.admin_delete_product(uuid)','execute') then raise exception 'public delete';end if;
end $$;
reset role;
do $$begin
 begin
 perform public.reserve_stock('a0000000-0000-4000-8000-000000000083','Teste interno',null,'[{"product_id":"a0000000-0000-4000-8000-000000000081","quantity":1}]');
 raise exception 'deleted item reserved';
 exception when raise_exception then if sqlerrm<>'INSUFFICIENT_STOCK' then raise;end if;end;
end $$;
rollback;
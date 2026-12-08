begin;
insert into public.products(id,name,price_cents,available,active) values('a0000000-0000-4000-8000-000000000001','TEMPORARIO ADMIN',1500,5,true);
select set_config('request.jwt.claim.sub',(select user_id::text from public.store_admins limit 1),true);
select set_config('request.jwt.claims',json_build_object('sub',(select user_id::text from public.store_admins limit 1),'role','authenticated')::text,true);
set local role authenticated;
do $$begin
 if public.admin_stock_operation('a0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000001','manual_sale',-2)<>3 then raise exception 'sale';end if;
 if public.admin_stock_operation('a0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000001','manual_sale',-2)<>3 then raise exception 'retry';end if;
 if (select available from public.products where id='a0000000-0000-4000-8000-000000000001')<>3 then raise exception 'duplicate debit';end if;
end $$;
reset role;
rollback;
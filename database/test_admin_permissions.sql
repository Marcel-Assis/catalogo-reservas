begin;
insert into public.products(id,name,price_cents,available,active) values('a0000000-0000-4000-8000-000000000001','TEMPORARIO ADMIN',1500,5,true);
select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000099',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000099","role":"authenticated"}',true);
set local role authenticated;
do $$begin
 begin
  perform public.admin_stock_operation('a0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000001','adjustment',1);
  raise exception 'unauthorized succeeded';
 exception when insufficient_privilege then null; end;
 if has_function_privilege('anon','public.admin_stock_operation(uuid,uuid,text,integer)','execute') or has_function_privilege('authenticated','public.create_customer_reservation(uuid,text,text,jsonb)','execute') or has_column_privilege('authenticated','public.products','available','UPDATE') then raise exception 'bad grants'; end if;
end $$;
reset role;
do $$begin if (select available from public.products where id='a0000000-0000-4000-8000-000000000001')<>5 then raise exception 'unauthorized stock mutation';end if;end $$;
rollback;
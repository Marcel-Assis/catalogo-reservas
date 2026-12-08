begin;
do $$
declare i int; p uuid; rid uuid; bucket text:=repeat('a',64);
begin
 for i in 1..8 loop if not public.consume_checkout_attempt(bucket) then raise exception 'early rate limit';end if;end loop;
 if public.consume_checkout_attempt(bucket) then raise exception 'rate limit failed';end if;
 insert into public.products(name,price_cents,available,active) values('TESTE TEMPORARIO CRON',100,1,true) returning id into p;
 rid:=public.create_customer_reservation(gen_random_uuid(),'Teste','00000000000',jsonb_build_array(jsonb_build_object('product_id',p,'quantity',1)));
 update public.reservations set expires_at=now()-interval '1 minute' where id=rid;
 if public.expire_due_reservations()<>1 then raise exception 'expiry worker';end if;
 if (select available from public.products where id=p)<>1 then raise exception 'expiry restock';end if;
 if public.expire_due_reservations()<>0 then raise exception 'double expiry';end if;
 if has_function_privilege('anon','public.consume_checkout_attempt(text)','execute') or has_function_privilege('authenticated','public.expire_due_reservations()','execute') then raise exception 'public privilege';end if;
end $$;
rollback;
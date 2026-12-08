begin;
do $$
declare p uuid; req uuid:=gen_random_uuid(); rid uuid; items jsonb;
begin
 insert into public.products(name,price_cents,available,active) values('TESTE NOME',100,2,true) returning id into p;
 items:=jsonb_build_array(jsonb_build_object('product_id',p,'quantity',1));
 update public.checkout_control set enabled=true where id=1;
 rid:=public.create_named_reservation(req,'Cliente teste',items);
 if (select customer_phone from public.reservations where id=rid) is not null or (select available from public.products where id=p)<>1 then raise exception 'test failed';end if;
 if public.create_named_reservation(req,'Cliente teste',items)<>rid or (select available from public.products where id=p)<>1 then raise exception 'retry failed';end if;
 begin perform public.create_named_reservation(req,'Outro nome',items);raise exception 'expected mismatch';exception when raise_exception then if sqlerrm<>'REQUEST_MISMATCH' then raise;end if;end;
 perform public.finish_reservation(rid,'cancelled');
 if (select available from public.products where id=p)<>2 then raise exception 'cancel failed';end if;
 if has_function_privilege('anon','public.create_named_reservation(uuid,text,jsonb)','execute') or has_function_privilege('authenticated','public.create_named_reservation(uuid,text,jsonb)','execute') then raise exception 'unexpected permission';end if;
end $$;
rollback;
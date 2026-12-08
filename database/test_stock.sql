begin;
do $$
declare p uuid; p2 uuid; rid uuid; req uuid:=gen_random_uuid(); items jsonb; qty int;
begin
 insert into public.products(name,price_cents,available,active) values('TESTE TEMPORARIO',1500,3,true) returning id into p;
 insert into public.products(name,price_cents,available,active) values('TESTE TEMPORARIO 2',1500,0,true) returning id into p2;
 items:=jsonb_build_array(jsonb_build_object('product_id',p,'quantity',2));
 rid:=public.reserve_stock(req,'Teste','00000000000',items);
 if (select available from public.products where id=p)<>1 then raise exception 'decrement failed'; end if;
 if public.reserve_stock(req,'Teste','00000000000',items)<>rid then raise exception 'idempotency failed'; end if;
 if (select available from public.products where id=p)<>1 then raise exception 'duplicate debit'; end if;
 begin
  perform public.reserve_stock(gen_random_uuid(),'Teste','00000000000',jsonb_build_array(jsonb_build_object('product_id',p,'quantity',1),jsonb_build_object('product_id',p2,'quantity',1)));
  raise exception 'expected rejection';
 exception when raise_exception then if sqlerrm<>'INSUFFICIENT_STOCK' then raise; end if; end;
 if (select available from public.products where id=p)<>1 then raise exception 'rollback failed'; end if;
 perform public.finish_reservation(rid,'cancelled');
 perform public.finish_reservation(rid,'cancelled');
 if (select available from public.products where id=p)<>3 then raise exception 'cancel failed'; end if;
 rid:=public.reserve_stock(gen_random_uuid(),'Teste','00000000000',items);
 perform public.finish_reservation(rid,'sold');
 if (select available from public.products where id=p)<>1 then raise exception 'sale double debit'; end if;
 if public.adjust_stock(p,2)<>3 then raise exception 'adjust failed'; end if;
 if has_function_privilege('anon','public.reserve_stock(uuid,text,text,jsonb)','execute') or has_function_privilege('authenticated','public.finish_reservation(uuid,text)','execute') then raise exception 'permissions failed'; end if;
end $$;
rollback;
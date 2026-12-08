begin;
do $$
declare p uuid; rid uuid; req uuid:=gen_random_uuid(); items jsonb;
begin
 if (public.checkout_launch_status()->>'enabled')::boolean then raise exception 'not paused';end if;
 begin perform public.set_checkout_enabled(true);raise exception 'expected failure';exception when raise_exception then if sqlerrm<>'LAUNCH_REQUIREMENTS' then raise;end if;end;
 insert into public.products(name,price_cents,available,active,image_paths) values('TESTE TEMPORARIO',100,2,true,array['test.png']) returning id into p;
 items:=jsonb_build_array(jsonb_build_object('product_id',p,'quantity',1));
 begin perform public.create_public_reservation(req,'Teste','00000000000',items);raise exception 'expected pause';exception when raise_exception then if sqlerrm<>'CHECKOUT_PAUSED' then raise;end if;end;
 if not public.record_checkout_test() then raise exception 'test failure';end if;
 update public.store_settings set whatsapp='5500000000000' where id=1;
 perform public.set_checkout_enabled(true);
 rid:=public.create_public_reservation(req,'Teste','00000000000',items);
 perform public.set_checkout_enabled(false);
 if public.create_public_reservation(req,'Teste','00000000000',items)<>rid then raise exception 'retry failed';end if;
 if (select available from public.products where id=p)<>1 then raise exception 'duplicate';end if;
 if has_function_privilege('anon','public.set_checkout_enabled(boolean)','execute') or has_function_privilege('authenticated','public.create_public_reservation(uuid,text,text,jsonb)','execute') then raise exception 'public access';end if;
end $$;
rollback;
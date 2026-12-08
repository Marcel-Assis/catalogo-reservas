begin;
CREATE OR REPLACE FUNCTION public.checkout_self_test()
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare p uuid; rid uuid; req uuid:=gen_random_uuid(); items jsonb; phone text:='000'||lpad(floor(random()*1000000000)::bigint::text,9,'0'); passed boolean:=false;
begin
 begin
  insert into public.products(name,price_cents,available,active) values('TESTE INTERNO TEMPORARIO',100,2,true) returning id into p;
  items:=jsonb_build_array(jsonb_build_object('product_id',p,'quantity',1));
  rid:=public.create_customer_reservation(req,'Teste interno',phone,items);
  if (select available from public.products where id=p)<>1 then raise exception 'SELF_TEST_FAILED'; end if;
  if public.create_customer_reservation(req,'Teste interno',phone,items)<>rid or (select available from public.products where id=p)<>1 then raise exception 'SELF_TEST_FAILED'; end if;
  perform public.finish_reservation(rid,'cancelled');
  if (select available from public.products where id=p)<>2 or (select status from public.reservations where id=rid)<>'cancelled' then raise exception 'SELF_TEST_FAILED'; end if;
  passed:=true;
  raise exception using errcode='ZX001',message='ROLLBACK_TEST_ONLY';
 exception when sqlstate 'ZX001' then
  return passed and not exists(select 1 from public.products where id=p) and not exists(select 1 from public.reservations where id=rid);
 end;
end $function$
;
revoke execute on function public.checkout_self_test() from public,anon,authenticated;
grant execute on function public.checkout_self_test() to service_role;
commit;
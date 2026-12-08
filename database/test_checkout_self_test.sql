begin;
set local role service_role;
do $$begin if not public.checkout_self_test() then raise exception 'self test failed'; end if;end$$;
reset role;
do $$begin if has_function_privilege('anon','public.checkout_self_test()','execute') or has_function_privilege('authenticated','public.checkout_self_test()','execute') then raise exception 'unexpected access';end if;if exists(select 1 from public.products where name='TESTE INTERNO TEMPORARIO') then raise exception 'test leaked';end if;end$$;
rollback;
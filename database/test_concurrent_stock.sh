#!/usr/bin/env bash
set -euo pipefail
: "${PG_CONTAINER:?PG_CONTAINER missing}"
sql(){ docker exec -i "$PG_CONTAINER" psql -X -U postgres -v ON_ERROR_STOP=1 "$@"; }
sql -c "insert into public.products(id,name,price_cents,available,active) values ('00000000-0000-4000-8000-000000000001','Última unidade teste',1500,1,true)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
set +e
sql -c "begin; select public.create_customer_reservation('00000000-0000-4000-8000-000000000011','Teste A','00000000001','[{\"product_id\":\"00000000-0000-4000-8000-000000000001\",\"quantity\":1}]'::jsonb); select pg_sleep(2); commit;" >"$tmp/a" 2>&1 &
a=$!
sleep .3
sql -c "select public.create_customer_reservation('00000000-0000-4000-8000-000000000012','Teste B','00000000002','[{\"product_id\":\"00000000-0000-4000-8000-000000000001\",\"quantity\":1}]'::jsonb)" >"$tmp/b" 2>&1 &
b=$!
wait "$a"; ra=$?
wait "$b"; rb=$?
set -e
if [[ "$ra" == 0 && "$rb" != 0 ]]; then grep -q INSUFFICIENT_STOCK "$tmp/b"
elif [[ "$rb" == 0 && "$ra" != 0 ]]; then grep -q INSUFFICIENT_STOCK "$tmp/a"
else cat "$tmp/a" "$tmp/b"; exit 1; fi
sql -c "do \$\$ begin if (select available from public.products where id='00000000-0000-4000-8000-000000000001')<>0 or (select count(*) from public.reservation_items where product_id='00000000-0000-4000-8000-000000000001')<>1 then raise exception 'concurrency invariant'; end if; end \$\$;"
echo "Concorrência: exatamente uma reserva, estoque zero."

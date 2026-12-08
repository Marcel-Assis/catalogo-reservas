begin;
create table public.checkout_limits(
 bucket text not null check(bucket ~ '^[0-9a-f]{64}$'),
 window_start timestamptz not null,
 attempts integer not null check(attempts between 1 and 8),
 primary key(bucket,window_start)
);
alter table public.checkout_limits enable row level security;
revoke all on public.checkout_limits from public,anon,authenticated;
grant select,insert,update,delete on public.checkout_limits to service_role;
create function public.consume_checkout_attempt(p_bucket text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; w timestamptz:=date_bin(interval '15 minutes',now(),'2000-01-01 00:00:00+00'::timestamptz);
begin
 if p_bucket is null or p_bucket !~ '^[0-9a-f]{64}$' then raise exception 'INVALID_BUCKET'; end if;
 insert into public.checkout_limits(bucket,window_start,attempts) values(p_bucket,w,1)
 on conflict(bucket,window_start) do update set attempts=public.checkout_limits.attempts+1 where public.checkout_limits.attempts<8 returning attempts into n;
 return n is not null;
end $$;
create function public.expire_due_reservations()
returns integer language plpgsql security invoker set search_path='' as $$
declare rid uuid; n integer:=0;
begin
 for rid in select id from public.reservations where status='reserved' and expires_at<=now() order by expires_at,id limit 1 for update skip locked loop
  if public.expire_reservation(rid) then n:=n+1; end if;
 end loop;
 delete from public.checkout_limits where window_start<now()-interval '1 day';
 return n;
end $$;
revoke execute on function public.consume_checkout_attempt(text),public.expire_due_reservations() from public,anon,authenticated;
grant execute on function public.consume_checkout_attempt(text),public.expire_due_reservations() to service_role;
commit;
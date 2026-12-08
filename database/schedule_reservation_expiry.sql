begin;
create extension if not exists pg_cron;
select cron.schedule('catalogo-expire-reservations','* * * * *','select public.expire_due_reservations()');
commit;
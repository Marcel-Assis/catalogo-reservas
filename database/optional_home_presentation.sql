begin;
alter table public.store_settings add column show_hero boolean not null default true;
grant update(show_hero) on public.store_settings to authenticated;
commit;
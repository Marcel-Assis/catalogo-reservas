begin;
create table public.store_settings (
 id integer primary key default 1 check(id=1),
 name text not null default 'Minha coleção' check(char_length(trim(name)) between 1 and 70),
 subtitle text not null default 'Feito com carinho' check(char_length(subtitle)<=100),
 headline text not null default 'Pequenos detalhes, muito encanto.' check(char_length(headline)<=150),
 description text not null default 'Escolha suas estampas favoritas e reserve sem pagar agora.' check(char_length(description)<=300),
 palette text not null default 'rosa' check(palette in ('rosa','lavanda','azul','verde','neutro')),
 symbol text not null default '♡' check(symbol in ('♡','✿','★','🎀','✦')),
 style text not null default 'delicado' check(style in ('minimalista','delicado','classico')),
 logo_path text not null default '',
 banner_path text not null default '',
 show_prices boolean not null default true,
 show_stock boolean not null default true,
 whatsapp text not null default '' check(whatsapp='' or whatsapp ~ '^[0-9]{10,15}$')
);
insert into public.store_settings(id) values(1);
alter table public.store_settings enable row level security;
revoke all on public.store_settings from public,anon,authenticated;
grant select on public.store_settings to anon,authenticated;
grant update(name,subtitle,headline,description,palette,symbol,style,logo_path,banner_path,show_prices,show_stock,whatsapp) on public.store_settings to authenticated;
create policy public_settings on public.store_settings for select to anon,authenticated using(true);
create policy admin_settings on public.store_settings for update to authenticated using(exists(select 1 from public.store_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
grant insert(name,category,description,price_cents,available,image_paths,active) on public.products to authenticated;
grant update(name,category,description,price_cents,image_paths,active) on public.products to authenticated;
create policy admin_insert_products on public.products for insert to authenticated with check(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy admin_update_products on public.products for update to authenticated using(exists(select 1 from public.store_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy admin_upload_images on storage.objects for insert to authenticated with check(bucket_id='product-images' and exists(select 1 from public.store_admins where user_id=(select auth.uid())));
commit;
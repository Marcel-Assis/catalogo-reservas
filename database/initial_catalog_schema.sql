begin;
create table public.store_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(trim(name)) between 1 and 100),
 category text not null default 'Geral',
 description text not null default '',
 price_cents integer not null check (price_cents >= 0),
 available integer not null default 0 check (available >= 0),
 image_paths text[] not null default '{}',
 active boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.reservations (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null unique,
 customer_name text not null check (char_length(trim(customer_name)) between 1 and 100),
 customer_phone text not null check (customer_phone ~ '^[0-9]{10,15}$'),
 status text not null default 'reserved' check (status in ('reserved','sold','cancelled')),
 created_at timestamptz not null default now()
);
create table public.reservation_items (
 reservation_id uuid not null references public.reservations(id),
 product_id uuid not null references public.products(id),
 product_name text not null,
 quantity integer not null check (quantity between 1 and 100),
 price_cents integer not null check (price_cents >= 0),
 primary key (reservation_id,product_id)
);
create index reservation_items_product_idx on public.reservation_items(product_id);
alter table public.store_admins enable row level security;
alter table public.products enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_items enable row level security;
revoke all on public.store_admins,public.products,public.reservations,public.reservation_items from public,anon,authenticated;
grant select on public.products to anon,authenticated;
grant select on public.store_admins,public.reservations,public.reservation_items to authenticated;
grant select,insert,update,delete on public.store_admins,public.products,public.reservations,public.reservation_items to service_role;
create policy own_admin on public.store_admins for select to authenticated using (user_id=(select auth.uid()));
create policy visible_products on public.products for select to anon,authenticated using (active);
create policy admin_products on public.products for select to authenticated using (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy admin_reservations on public.reservations for select to authenticated using (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy admin_items on public.reservation_items for select to authenticated using (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
-- Mutation endpoints are intentionally not granted to browser roles. A server
-- must verify authorization, input, idempotency and anti-abuse before calling.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']);
commit;
begin;
alter table public.store_settings add column custom_colors boolean not null default false,
 add column color_bg text not null default '#FFF5F8' check(color_bg ~ '^#[0-9a-fA-F]{6}$'),
 add column color_accent text not null default '#B92560' check(color_accent ~ '^#[0-9a-fA-F]{6}$'),
 add column color_soft text not null default '#FCE0EB' check(color_soft ~ '^#[0-9a-fA-F]{6}$'),
 add column icon_192_path text not null default '' check(icon_192_path='' or icon_192_path ~ '^[0-9a-f-]{36}\.png$'),
 add column icon_512_path text not null default '' check(icon_512_path='' or icon_512_path ~ '^[0-9a-f-]{36}\.png$');
grant update(custom_colors,color_bg,color_accent,color_soft,icon_192_path,icon_512_path) on public.store_settings to authenticated;
commit;
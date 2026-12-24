-- LocalMarket Connect V1 schema. Run in the Supabase SQL editor or via the Supabase CLI.
create type public.app_role as enum ('buyer', 'seller', 'admin');
create type public.listing_status as enum ('pending', 'approved', 'rejected');
create type public.product_availability as enum ('in_stock', 'pre_order_only');
create type public.order_status as enum ('pending', 'pending_pickup', 'fulfilled');
create type public.payment_preference as enum ('cash_on_pickup', 'gcash', 'maya');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone_number text not null unique check (phone_number ~ '^(09[0-9]{9}|\+639[0-9]{9})$'),
  email text,
  barangay text not null,
  role public.app_role not null default 'buyer',
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare
  assigned_role public.app_role;
begin
  assigned_role := case when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.app_role else 'buyer'::public.app_role end;
  insert into public.profiles (id, full_name, phone_number, email, barangay, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'New user'),
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone_number'),
    new.raw_user_meta_data ->> 'email',
    coalesce(new.raw_user_meta_data ->> 'barangay', 'Unspecified'),
    assigned_role
  );
  if assigned_role = 'seller' then
    insert into public.seller_directory (id, display_name, shop_name, barangay)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', 'Local seller'), coalesce(new.raw_user_meta_data ->> 'shop_name', 'My shop'), coalesce(new.raw_user_meta_data ->> 'barangay', 'Unspecified'));
  end if;
  return new;
end;
$$;

create table public.seller_directory (
  id uuid primary key references public.profiles(id) on delete cascade,
  display_name text not null,
  shop_name text not null,
  bio text not null default '',
  barangay text not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  created_at timestamptz not null default now()
);

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  category text not null check (category in ('Fresh produce', 'Cooked food', 'Crafts', 'Home services')),
  price numeric(12,2) not null check (price > 0),
  unit text not null default 'unit',
  stock_quantity integer not null check (stock_quantity >= 0),
  availability public.product_availability not null default 'in_stock',
  listing_status public.listing_status not null default 'pending',
  description text not null default '',
  harvest_label text,
  harvest_date date,
  photo_path text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  seller_name text not null,
  seller_barangay text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.preorder_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  harvest_date date not null,
  stock_quantity integer not null check (stock_quantity >= 0),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.pickup_points (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  barangay text not null,
  day_label text not null check (day_label in ('Day 1', 'Day 2', 'Day 3')),
  pickup_time time not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.pickup_suggestions (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  buyer_name text not null,
  suggestion text not null check (char_length(trim(suggestion)) > 0),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  product_id uuid not null references public.products(id),
  pickup_point_id uuid not null references public.pickup_points(id),
  buyer_name text not null,
  seller_name text not null,
  product_name text not null,
  pickup_label text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price > 0),
  total numeric(12,2) generated always as (quantity * unit_price) stored,
  payment_preference public.payment_preference not null,
  status public.order_status not null default 'pending',
  created_at timestamptz not null default now(),
  fulfilled_at timestamptz
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  buyer_name text not null,
  seller_name text not null,
  product_name text not null default 'Product inquiry',
  created_at timestamptz not null default now(),
  unique (buyer_id, seller_id, product_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  sender_name text not null,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.content_flags (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  product_id uuid references public.products(id) on delete cascade,
  product_name text not null,
  reporter_name text not null,
  reason text not null,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.seller_directory enable row level security;
alter table public.products enable row level security;
alter table public.preorder_batches enable row level security;
alter table public.pickup_points enable row level security;
alter table public.pickup_suggestions enable row level security;
alter table public.orders enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.content_flags enable row level security;

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.prevent_profile_role_change() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an administrator can change account roles';
  end if;
  return new;
end;
$$;

create trigger prevent_profile_role_change
  before update of role on public.profiles
  for each row execute procedure public.prevent_profile_role_change();

create policy "profiles read own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "seller directory read" on public.seller_directory for select to authenticated using (true);
create policy "seller directory update own" on public.seller_directory for update to authenticated using (id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role = 'seller')) with check (id = auth.uid());

create policy "approved products read" on public.products for select to authenticated using (listing_status = 'approved' or seller_id = auth.uid() or public.is_admin());
create policy "sellers create own products" on public.products for insert to authenticated with check (seller_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role = 'seller'));
create policy "sellers update own products" on public.products for update to authenticated using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());
create policy "sellers delete own products" on public.products for delete to authenticated using (seller_id = auth.uid() or public.is_admin());

create function public.protect_product_moderation() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.listing_status := 'pending'::public.listing_status;
    end if;
  elsif new.listing_status is distinct from old.listing_status and not public.is_admin() then
    raise exception 'Only an administrator can moderate listings';
  end if;
  return new;
end;
$$;

create trigger protect_product_moderation
  before insert or update on public.products
  for each row execute procedure public.protect_product_moderation();

create function public.sync_product_seller_details() returns trigger
language plpgsql
set search_path = public
as $$
begin
  select shop_name, barangay into new.seller_name, new.seller_barangay
  from public.seller_directory where id = new.seller_id;
  if new.seller_name is null or new.seller_barangay is null then
    raise exception 'Seller profile is not available';
  end if;
  return new;
end;
$$;

create trigger sync_product_seller_details
  before insert or update on public.products
  for each row execute procedure public.sync_product_seller_details();

create function public.sync_message_sender_name() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select full_name into new.sender_name from public.profiles where id = new.sender_id;
  if new.sender_name is null then raise exception 'Message sender profile is not available'; end if;
  return new;
end;
$$;

create trigger sync_message_sender_name
  before insert on public.messages
  for each row execute procedure public.sync_message_sender_name();

create function public.sync_conversation_names() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select full_name into new.buyer_name from public.profiles where id = new.buyer_id and role = 'buyer';
  select shop_name into new.seller_name from public.seller_directory where id = new.seller_id;
  if new.buyer_name is null or new.seller_name is null then
    raise exception 'Conversation participants are not available';
  end if;
  if new.product_id is not null then
    select name into new.product_name from public.products where id = new.product_id and seller_id = new.seller_id and listing_status = 'approved';
    if new.product_name is null then raise exception 'The selected listing is not available'; end if;
  else
    new.product_name := 'General inquiry';
  end if;
  return new;
end;
$$;

create trigger sync_conversation_names
  before insert on public.conversations
  for each row execute procedure public.sync_conversation_names();

create function public.sync_flag_reporter_name() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select full_name into new.reporter_name from public.profiles where id = new.reporter_id;
  if new.reporter_name is null then raise exception 'Reporter profile is not available'; end if;
  return new;
end;
$$;

create trigger sync_flag_reporter_name
  before insert on public.content_flags
  for each row execute procedure public.sync_flag_reporter_name();

create function public.sync_pickup_suggestion_buyer_name() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select full_name into new.buyer_name from public.profiles where id = new.buyer_id;
  if new.buyer_name is null then raise exception 'Suggestion author profile is not available'; end if;
  return new;
end;
$$;

create trigger sync_pickup_suggestion_buyer_name
  before insert on public.pickup_suggestions
  for each row execute procedure public.sync_pickup_suggestion_buyer_name();

create policy "batches read visible products" on public.preorder_batches for select to authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.listing_status = 'approved' or p.seller_id = auth.uid() or public.is_admin())));
create policy "sellers manage own batches" on public.preorder_batches for all to authenticated using (exists (select 1 from public.products where id = product_id and seller_id = auth.uid()) or public.is_admin()) with check (exists (select 1 from public.products where id = product_id and seller_id = auth.uid()) or public.is_admin());

create policy "pickup points read" on public.pickup_points for select to authenticated using (is_active or public.is_admin());
create policy "admins manage pickup points" on public.pickup_points for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "buyers suggest points" on public.pickup_suggestions for insert to authenticated with check (buyer_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role = 'buyer'));
create policy "buyers read own suggestions" on public.pickup_suggestions for select to authenticated using (buyer_id = auth.uid() or public.is_admin());
create policy "admins manage pickup suggestions" on public.pickup_suggestions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "order parties read" on public.orders for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());
create policy "sellers advance order status" on public.orders for update to authenticated using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());

create function public.protect_order_updates() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if old.seller_id <> auth.uid()
      or new.buyer_id is distinct from old.buyer_id
      or new.seller_id is distinct from old.seller_id
      or new.product_id is distinct from old.product_id
      or new.pickup_point_id is distinct from old.pickup_point_id
      or new.buyer_name is distinct from old.buyer_name
      or new.seller_name is distinct from old.seller_name
      or new.product_name is distinct from old.product_name
      or new.pickup_label is distinct from old.pickup_label
      or new.quantity is distinct from old.quantity
      or new.unit_price is distinct from old.unit_price
      or (old.status = 'fulfilled' and new.status <> old.status)
      or (old.status = 'pending_pickup' and new.status = 'pending')
    then
      raise exception 'Sellers may only advance the status of their orders';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_order_updates
  before update on public.orders
  for each row execute procedure public.protect_order_updates();

create policy "conversation participants read" on public.conversations for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "buyers start conversations" on public.conversations for insert to authenticated with check (
  buyer_id = auth.uid()
  and exists (select 1 from public.profiles where id = auth.uid() and role = 'buyer')
  and exists (select 1 from public.seller_directory where id = seller_id)
  and (product_id is null or exists (select 1 from public.products where id = product_id and seller_id = conversations.seller_id and listing_status = 'approved'))
);
create policy "participants read messages" on public.messages for select to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())));
create policy "participants send messages" on public.messages for insert to authenticated with check (sender_id = auth.uid() and exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())));

create policy "signed in users flag content" on public.content_flags for insert to authenticated with check (reporter_id = auth.uid());
create policy "admins manage flags" on public.content_flags for all to authenticated using (public.is_admin()) with check (public.is_admin());

create unique index conversations_buyer_seller_product_unique on public.conversations (buyer_id, seller_id, product_id) where product_id is not null;
create unique index conversations_buyer_seller_general_unique on public.conversations (buyer_id, seller_id) where product_id is null;

create index profiles_barangay_idx on public.profiles (barangay);
create index products_discovery_idx on public.products (category, listing_status, created_at desc);
create index products_seller_idx on public.products (seller_id);
create index orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index orders_seller_idx on public.orders (seller_id, status, created_at desc);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function public.create_marketplace_order(
  p_product_id uuid,
  p_pickup_point_id uuid,
  p_quantity integer,
  p_payment public.payment_preference
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer public.profiles%rowtype;
  v_product public.products%rowtype;
  v_pickup public.pickup_points%rowtype;
  v_order_id uuid;
begin
  select * into v_buyer from public.profiles where id = auth.uid() and role = 'buyer';
  if not found then raise exception 'Only buyer accounts can place orders'; end if;
  if p_quantity < 1 then raise exception 'Quantity must be at least one'; end if;

  select * into v_product from public.products
  where id = p_product_id and listing_status = 'approved'
  for update;
  if not found then raise exception 'This listing is no longer available'; end if;
  if v_product.stock_quantity < p_quantity then raise exception 'There is not enough stock for this order'; end if;

  select * into v_pickup from public.pickup_points where id = p_pickup_point_id and is_active;
  if not found then raise exception 'The selected pickup point is unavailable'; end if;

  insert into public.orders (buyer_id, seller_id, product_id, pickup_point_id, buyer_name, seller_name, product_name, pickup_label, quantity, unit_price, payment_preference)
  values (v_buyer.id, v_product.seller_id, v_product.id, v_pickup.id, v_buyer.full_name, v_product.seller_name, v_product.name,
    v_pickup.name || ' · ' || v_pickup.day_label || ' · ' || to_char(v_pickup.pickup_time, 'FMHH12:MI AM'),
    p_quantity, v_product.price, p_payment)
  returning id into v_order_id;

  update public.products set stock_quantity = stock_quantity - p_quantity, updated_at = now() where id = v_product.id;
  return v_order_id;
end;
$$;

revoke all on function public.create_marketplace_order(uuid, uuid, integer, public.payment_preference) from public;
grant execute on function public.create_marketplace_order(uuid, uuid, integer, public.payment_preference) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

create policy "public product photos read" on storage.objects for select using (bucket_id = 'product-photos');
create policy "sellers upload own product photos" on storage.objects for insert to authenticated with check (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text and exists (select 1 from public.profiles where id = auth.uid() and role = 'seller'));
create policy "sellers update own product photos" on storage.objects for update to authenticated using (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sellers delete own product photos" on storage.objects for delete to authenticated using (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- Al Aziz Restaurant Sahiwal — Complete Database Setup for Schema `al_aziz`
-- ============================================================================
-- Includes: 10 tables + indexes, RLS security policies, create_order function,
-- service_role grants, 3 storage buckets + storage policies, and verified menu seed
-- (9 categories, 68 dishes, 101 real portion prices, WhatsApp 923196526413).
--
-- Runs ONLY inside schema `al_aziz` (never touches POS tables or POS buckets).
-- Intended for a fresh setup: run this file ONCE in Supabase Dashboard -> SQL Editor.
-- (If tables already exist with data, they are already set up — do not re-run blindly.)
-- After running on a brand-new database, add `al_aziz` under Project Settings ->
-- Data API -> Exposed schemas and set NEXT_PUBLIC_SUPABASE_DB_SCHEMA=al_aziz.
-- ============================================================================

-- Rendered for isolated PostgreSQL schema "al_aziz" (do not edit by hand).
create schema if not exists al_aziz;
grant usage on schema al_aziz to anon, authenticated, service_role;

-- Al Aziz Restaurant Sahiwal — Initial Schema
-- Canonical migration for a dedicated Supabase project (public schema).
-- All monetary values are integer Pakistani Rupees (PKR). Never floats.

create extension if not exists pgcrypto with schema extensions;

create table if not exists al_aziz.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists al_aziz.menu_categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null check (char_length(btrim(name_en)) between 1 and 120),
  name_ur text not null check (char_length(btrim(name_ur)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists al_aziz.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references al_aziz.menu_categories (id) on delete restrict,
  name_en text not null check (char_length(btrim(name_en)) between 1 and 160),
  name_ur text not null check (char_length(btrim(name_ur)) between 1 and 160),
  description text not null default '',
  image_path text not null check (char_length(btrim(image_path)) > 0),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  badge text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menu_items_category on al_aziz.menu_items (category_id, sort_order);
create index if not exists idx_menu_items_available on al_aziz.menu_items (is_available) where is_available = true;
create index if not exists idx_menu_items_featured on al_aziz.menu_items (is_featured) where is_featured = true;

create table if not exists al_aziz.menu_item_prices (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references al_aziz.menu_items (id) on delete cascade,
  portion text not null check (portion in ('half', 'full', 'single')),
  price_pkr integer not null check (price_pkr > 0 and price_pkr <= 10000000),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_menu_item_price_portion unique (menu_item_id, portion)
);

create index if not exists idx_menu_item_prices_item on al_aziz.menu_item_prices (menu_item_id) where is_available = true;

create table if not exists al_aziz.menu_item_options (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references al_aziz.menu_items (id) on delete cascade,
  option_group text not null check (char_length(btrim(option_group)) > 0),
  option_name text not null check (char_length(btrim(option_name)) > 0),
  price_delta_pkr integer not null default 0 check (price_delta_pkr >= 0 and price_delta_pkr <= 1000000),
  is_required boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_menu_item_option unique (menu_item_id, option_group, option_name)
);

create index if not exists idx_menu_item_options_item on al_aziz.menu_item_options (menu_item_id) where is_active = true;

create table if not exists al_aziz.restaurant_settings (
  id uuid primary key default gen_random_uuid(),
  restaurant_name_ur text not null,
  phone_primary text not null,
  phone_secondary text,
  whatsapp_number text not null check (whatsapp_number ~ '^[0-9]{10,15}$'),
  address text not null,
  opening_hours text not null,
  delivery_enabled boolean not null default true,
  delivery_fee_pkr integer check (delivery_fee_pkr is null or (delivery_fee_pkr >= 0 and delivery_fee_pkr <= 1000000)),
  minimum_order_pkr integer not null default 0 check (minimum_order_pkr >= 0 and minimum_order_pkr <= 100000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists al_aziz.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique check (order_number ~ '^AZ-[0-9]{6}$'),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
  customer_phone text not null check (customer_phone ~ '^03[0-9]{9}$'),
  order_type text not null check (order_type in ('delivery', 'takeaway', 'dine_in')),
  delivery_address text check (delivery_address is null or char_length(btrim(delivery_address)) between 8 and 400),
  delivery_area text check (delivery_area is null or char_length(delivery_area) <= 120),
  delivery_instructions text check (delivery_instructions is null or char_length(delivery_instructions) <= 500),
  customer_notes text check (customer_notes is null or char_length(customer_notes) <= 1000),
  subtotal_pkr integer not null check (subtotal_pkr >= 0),
  delivery_fee_pkr integer check (delivery_fee_pkr is null or delivery_fee_pkr >= 0),
  total_pkr integer not null check (total_pkr >= 0 and total_pkr = subtotal_pkr + coalesce(delivery_fee_pkr, 0)),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled')
  ),
  assigned_to uuid references al_aziz.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_delivery_address_required check (
    order_type <> 'delivery' or (delivery_address is not null and char_length(btrim(delivery_address)) >= 8)
  )
);

create index if not exists idx_orders_created_at on al_aziz.orders (created_at desc);
create index if not exists idx_orders_status on al_aziz.orders (status);
create index if not exists idx_orders_assigned_to on al_aziz.orders (assigned_to) where assigned_to is not null;
create index if not exists idx_orders_customer_phone on al_aziz.orders (customer_phone);

create table if not exists al_aziz.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references al_aziz.orders (id) on delete cascade,
  menu_item_id uuid references al_aziz.menu_items (id) on delete set null,
  item_name_en_snapshot text not null,
  item_name_ur_snapshot text not null,
  portion text not null check (portion in ('half', 'full', 'single')),
  unit_price_pkr integer not null check (unit_price_pkr >= 0),
  quantity integer not null check (quantity >= 1 and quantity <= 50),
  line_total_pkr integer not null check (line_total_pkr >= 0 and line_total_pkr = unit_price_pkr * quantity),
  special_instructions text not null default '' check (char_length(special_instructions) <= 500),
  selected_options jsonb not null default '[]'::jsonb check (jsonb_typeof(selected_options) = 'array'),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on al_aziz.order_items (order_id);
create index if not exists idx_order_items_menu_item on al_aziz.order_items (menu_item_id) where menu_item_id is not null;

create table if not exists al_aziz.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on al_aziz.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_entity on al_aziz.admin_audit_logs (entity_type, entity_id);

-- Internal helper table for atomic database-backed order rate limiting (no API grants).
create table if not exists al_aziz.order_rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);
alter table al_aziz.order_rate_limits enable row level security;

-- Timestamp maintenance -------------------------------------------------------
create or replace function al_aziz.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_categories_updated on al_aziz.menu_categories;
create trigger trg_menu_categories_updated
  before update on al_aziz.menu_categories
  for each row execute function al_aziz.set_updated_at();

drop trigger if exists trg_menu_items_updated on al_aziz.menu_items;
create trigger trg_menu_items_updated
  before update on al_aziz.menu_items
  for each row execute function al_aziz.set_updated_at();

drop trigger if exists trg_menu_item_prices_updated on al_aziz.menu_item_prices;
create trigger trg_menu_item_prices_updated
  before update on al_aziz.menu_item_prices
  for each row execute function al_aziz.set_updated_at();

drop trigger if exists trg_menu_item_options_updated on al_aziz.menu_item_options;
create trigger trg_menu_item_options_updated
  before update on al_aziz.menu_item_options
  for each row execute function al_aziz.set_updated_at();

drop trigger if exists trg_restaurant_settings_updated on al_aziz.restaurant_settings;
create trigger trg_restaurant_settings_updated
  before update on al_aziz.restaurant_settings
  for each row execute function al_aziz.set_updated_at();

drop trigger if exists trg_orders_updated on al_aziz.orders;
create trigger trg_orders_updated
  before update on al_aziz.orders
  for each row execute function al_aziz.set_updated_at();

-- Role helpers (SECURITY DEFINER so RLS policies never recurse on profiles) -----
create or replace function al_aziz.is_admin()
returns boolean
language sql
stable
security definer
set search_path = al_aziz, pg_temp
as $$
  select exists (
    select 1 from al_aziz.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function al_aziz.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = al_aziz, pg_temp
as $$
  select exists (
    select 1 from al_aziz.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'staff')
  );
$$;

grant execute on function al_aziz.is_admin() to anon, authenticated, service_role;
grant execute on function al_aziz.is_staff_or_admin() to anon, authenticated, service_role;

-- Protect against removing the last admin and restrict staff order field edits --
create or replace function al_aziz.guard_profile_admin_count()
returns trigger
language plpgsql
security definer
set search_path = al_aziz, pg_temp
as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role is distinct from 'admin') then
    if not exists (
      select 1 from al_aziz.profiles p where p.role = 'admin' and p.id <> old.id
    ) then
      raise exception 'At least one administrator account must remain';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_admin on al_aziz.profiles;
create trigger trg_profiles_guard_admin
  before update or delete on al_aziz.profiles
  for each row execute function al_aziz.guard_profile_admin_count();

create or replace function al_aziz.guard_order_staff_update()
returns trigger
language plpgsql
security definer
set search_path = al_aziz, pg_temp
as $$
begin
  -- Service role, database admins and verified restaurant admins may edit freely.
  if al_aziz.is_admin() or auth.role() = 'service_role' or auth.uid() is null then
    return new;
  end if;

  -- All other callers must pass staff RLS; only operational statuses and assignment to self.
  if new.status not in ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed') then
    raise exception 'Staff are not permitted to use this order status';
  end if;

  if new.customer_name is distinct from old.customer_name
     or new.customer_phone is distinct from old.customer_phone
     or new.order_type is distinct from old.order_type
     or new.delivery_address is distinct from old.delivery_address
     or new.delivery_area is distinct from old.delivery_area
     or new.delivery_instructions is distinct from old.delivery_instructions
     or new.customer_notes is distinct from old.customer_notes
     or new.subtotal_pkr is distinct from old.subtotal_pkr
     or new.delivery_fee_pkr is distinct from old.delivery_fee_pkr
     or new.total_pkr is distinct from old.total_pkr then
    raise exception 'Staff may only update order status and assignment';
  end if;

  if new.assigned_to is distinct from old.assigned_to
     and new.assigned_to is not null
     and new.assigned_to <> auth.uid() then
    raise exception 'Staff may only claim an order for themselves';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_orders_staff_guard on al_aziz.orders;
create trigger trg_orders_staff_guard
  before update on al_aziz.orders
  for each row execute function al_aziz.guard_order_staff_update();

-- Immutable audit logging for menu, prices, settings and order status -----------
create or replace function al_aziz.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = al_aziz, pg_temp
as $$
declare
  v_row jsonb;
  v_old jsonb;
  v_entity_id text;
  v_details jsonb := '{}'::jsonb;
  v_action text;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_old := case when tg_op <> 'INSERT' then to_jsonb(old) else null end;
  v_entity_id := v_row ->> 'id';

  if tg_table_name = 'orders' then
    v_details := jsonb_build_object(
      'order_number', v_row ->> 'order_number',
      'status', v_row ->> 'status'
    );
    if tg_op = 'UPDATE' and (v_row ->> 'status') is distinct from (v_old ->> 'status') then
      v_details := v_details || jsonb_build_object('previous_status', v_old ->> 'status');
    end if;
  elsif tg_table_name = 'menu_items' then
    v_details := jsonb_build_object(
      'name_en', v_row ->> 'name_en',
      'is_available', (v_row ->> 'is_available')::boolean,
      'is_featured', (v_row ->> 'is_featured')::boolean
    );
  elsif tg_table_name = 'menu_categories' then
    v_details := jsonb_build_object('name_en', v_row ->> 'name_en');
  elsif tg_table_name = 'menu_item_prices' then
    v_details := jsonb_build_object(
      'portion', v_row ->> 'portion',
      'price_pkr', (v_row ->> 'price_pkr')::integer,
      'menu_item_id', v_row ->> 'menu_item_id'
    );
  elsif tg_table_name = 'restaurant_settings' then
    v_details := jsonb_build_object(
      'delivery_enabled', (v_row ->> 'delivery_enabled')::boolean,
      'delivery_fee_pkr', case when v_row ->> 'delivery_fee_pkr' is null then null else (v_row ->> 'delivery_fee_pkr')::integer end,
      'minimum_order_pkr', (v_row ->> 'minimum_order_pkr')::integer
    );
  else
    v_details := jsonb_build_object('table', tg_table_name);
  end if;

  v_action := lower(tg_op) || '_' || tg_table_name;
  if tg_table_name = 'orders' and tg_op = 'UPDATE' and (v_row ->> 'status') is distinct from (v_old ->> 'status') then
    v_action := 'order_status_changed';
  end if;

  insert into al_aziz.admin_audit_logs (actor_user_id, action, entity_type, entity_id, details)
  values (auth.uid(), v_action, tg_table_name, v_entity_id, v_details);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_categories on al_aziz.menu_categories;
create trigger trg_audit_categories after insert or update or delete on al_aziz.menu_categories
  for each row execute function al_aziz.write_audit_log();

drop trigger if exists trg_audit_menu_items on al_aziz.menu_items;
create trigger trg_audit_menu_items after insert or update or delete on al_aziz.menu_items
  for each row execute function al_aziz.write_audit_log();

drop trigger if exists trg_audit_menu_prices on al_aziz.menu_item_prices;
create trigger trg_audit_menu_prices after insert or update or delete on al_aziz.menu_item_prices
  for each row execute function al_aziz.write_audit_log();

drop trigger if exists trg_audit_settings on al_aziz.restaurant_settings;
create trigger trg_audit_settings after insert or update on al_aziz.restaurant_settings
  for each row execute function al_aziz.write_audit_log();

drop trigger if exists trg_audit_orders on al_aziz.orders;
create trigger trg_audit_orders after insert or update on al_aziz.orders
  for each row execute function al_aziz.write_audit_log();

-- Atomic server-side order creation --------------------------------------------
-- Executable ONLY by service_role (invoked from /api/orders after Zod validation).
-- Re-validates availability, portion availability, options, minimum order, delivery
-- status and rate limits inside PostgreSQL, recomputes all prices in integer PKR,
-- allocates a unique AZ-XXXXXX reference and snapshots item names and prices.
create or replace function al_aziz.create_order(
  p_customer jsonb,
  p_items jsonb,
  p_client_ip text default 'unknown'
)
returns jsonb
language plpgsql
security definer
set search_path = al_aziz, pg_temp
as $$
declare
  v_settings al_aziz.restaurant_settings%rowtype;
  v_order_id uuid;
  v_order_number text;
  v_name text;
  v_phone text;
  v_type text;
  v_address text := null;
  v_area text := null;
  v_delivery_notes text := null;
  v_notes text;
  v_ip text := left(coalesce(nullif(btrim(p_client_ip), ''), 'unknown'), 120);
  v_rate_key text;
  v_rate_count integer;
  v_subtotal integer := 0;
  v_fee integer := 0;
  v_total integer := 0;
  v_elem jsonb;
  v_opt_elem jsonb;
  v_item_id uuid;
  v_opt_id uuid;
  v_opt_ids uuid[];
  v_portion text;
  v_qty integer;
  v_instr text;
  v_item_name_en text;
  v_item_name_ur text;
  v_portion_price integer;
  v_opt_delta integer;
  v_opt_json jsonb;
  v_req record;
  v_lines_payload jsonb := '[]'::jsonb;
  v_result_items jsonb := '[]'::jsonb;
begin
  -- Rate limit: at most 10 orders per network IP and 5 per customer phone per 10 minutes.
  if random() < 0.05 then
    delete from al_aziz.order_rate_limits where reset_at < now() - interval '1 hour';
  end if;

  v_rate_key := 'ip:' || v_ip;
  insert into al_aziz.order_rate_limits as rl (key, count, reset_at)
  values (v_rate_key, 1, now() + interval '10 minutes')
  on conflict (key) do update
    set count = case when rl.reset_at <= now() then 1 else rl.count + 1 end,
        reset_at = case when rl.reset_at <= now() then now() + interval '10 minutes' else rl.reset_at end
  returning rl.count into v_rate_count;
  if v_rate_count > 10 then
    raise exception 'Too many orders from this network. Please wait a few minutes and try again.';
  end if;

  v_name := btrim(coalesce(p_customer->>'customer_name', ''));
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Please enter a valid customer name.';
  end if;

  v_phone := btrim(coalesce(p_customer->>'customer_phone', ''));
  if v_phone !~ '^03[0-9]{9}$' then
    raise exception 'Please enter a valid Pakistani mobile number (03XX-XXXXXXX).';
  end if;

  v_type := lower(btrim(coalesce(p_customer->>'order_type', '')));
  if v_type not in ('delivery', 'takeaway', 'dine_in') then
    raise exception 'Please choose a valid order type.';
  end if;

  if v_type = 'delivery' then
    v_address := btrim(coalesce(p_customer->>'delivery_address', ''));
    v_area := left(btrim(coalesce(p_customer->>'delivery_area', '')), 120);
    v_delivery_notes := left(btrim(coalesce(p_customer->>'delivery_instructions', '')), 500);
    if char_length(v_address) < 8 or char_length(v_address) > 400 then
      raise exception 'Please enter your complete delivery address.';
    end if;
  end if;

  v_notes := left(btrim(coalesce(p_customer->>'customer_notes', '')), 1000);

  v_rate_key := 'phone:' || v_phone;
  insert into al_aziz.order_rate_limits as rl (key, count, reset_at)
  values (v_rate_key, 1, now() + interval '10 minutes')
  on conflict (key) do update
    set count = case when rl.reset_at <= now() then 1 else rl.count + 1 end,
        reset_at = case when rl.reset_at <= now() then now() + interval '10 minutes' else rl.reset_at end
  returning rl.count into v_rate_count;
  if v_rate_count > 5 then
    raise exception 'Too many orders for this phone number. Please contact the restaurant directly.';
  end if;

  select s.* into v_settings from al_aziz.restaurant_settings s order by s.created_at asc limit 1 for share;
  if not found then
    raise exception 'Restaurant ordering settings are not configured.';
  end if;

  if v_type = 'delivery' and not v_settings.delivery_enabled then
    raise exception 'Home delivery is currently unavailable. Please choose takeaway or dine in.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 60 then
    raise exception 'Your cart is empty or contains too many items.';
  end if;

  for v_elem in select value from jsonb_array_elements(p_items) loop
    begin
      v_item_id := (v_elem->>'menu_item_id')::uuid;
    exception when others then
      raise exception 'Invalid dish selected.';
    end;

    v_portion := lower(btrim(coalesce(v_elem->>'portion', '')));
    if v_portion not in ('half', 'full', 'single') then
      raise exception 'Invalid portion selected.';
    end if;

    begin
      v_qty := (v_elem->>'quantity')::int;
    exception when others then
      v_qty := 0;
    end;
    if v_qty < 1 or v_qty > 50 then
      raise exception 'Quantity must be between 1 and 50.';
    end if;

    v_instr := left(btrim(coalesce(v_elem->>'instructions', '')), 500);

    select mi.name_en, mi.name_ur into v_item_name_en, v_item_name_ur
    from al_aziz.menu_items mi
    join al_aziz.menu_categories mc on mc.id = mi.category_id
    where mi.id = v_item_id and mi.is_available = true and mc.is_active = true;
    if not found then
      raise exception 'One of the dishes in your cart is no longer available.';
    end if;

    select p.price_pkr into v_portion_price
    from al_aziz.menu_item_prices p
    where p.menu_item_id = v_item_id and p.portion = v_portion and p.is_available = true;
    if not found then
      raise exception '% is not available in the selected portion.', v_item_name_en;
    end if;

    v_opt_json := '[]'::jsonb;
    v_opt_delta := 0;
    v_opt_ids := array[]::uuid[];
    if v_elem ? 'option_ids' and jsonb_typeof(v_elem->'option_ids') = 'array' then
      for v_opt_elem in select value from jsonb_array_elements(v_elem->'option_ids') loop
        begin
          v_opt_id := (v_opt_elem #>> '{}')::uuid;
        exception when others then
          raise exception 'Invalid option selected.';
        end;
        if not (v_opt_id = any(v_opt_ids)) then
          v_opt_ids := array_append(v_opt_ids, v_opt_id);
        end if;
      end loop;
    end if;

    for v_req in
      select mo.id, mo.option_group, mo.option_name, mo.price_delta_pkr
      from al_aziz.menu_item_options mo
      where mo.menu_item_id = v_item_id and mo.is_active = true and mo.id = any(v_opt_ids)
      order by mo.option_group, mo.option_name
    loop
      v_opt_delta := v_opt_delta + v_req.price_delta_pkr;
      v_opt_json := v_opt_json || jsonb_build_array(jsonb_build_object(
        'id', v_req.id,
        'group', v_req.option_group,
        'name', v_req.option_name,
        'price_delta_pkr', v_req.price_delta_pkr
      ));
    end loop;

    -- Every active required option group must be satisfied.
    for v_req in
      select distinct mo.option_group
      from al_aziz.menu_item_options mo
      where mo.menu_item_id = v_item_id and mo.is_active = true and mo.is_required = true
    loop
      if not exists (
        select 1 from jsonb_array_elements(v_opt_json) o where o->>'group' = v_req.option_group
      ) then
        raise exception 'Please select an option from % for %.', v_req.option_group, v_item_name_en;
      end if;
    end loop;

    v_subtotal := v_subtotal + ((v_portion_price + v_opt_delta) * v_qty);

    v_lines_payload := v_lines_payload || jsonb_build_array(jsonb_build_object(
      'menu_item_id', v_item_id,
      'item_name_en_snapshot', v_item_name_en,
      'item_name_ur_snapshot', v_item_name_ur,
      'portion', v_portion,
      'unit_price_pkr', v_portion_price + v_opt_delta,
      'quantity', v_qty,
      'line_total_pkr', (v_portion_price + v_opt_delta) * v_qty,
      'special_instructions', v_instr,
      'selected_options', v_opt_json
    ));

    v_result_items := v_result_items || jsonb_build_array(jsonb_build_object(
      'menuItemId', v_item_id,
      'nameEn', v_item_name_en,
      'nameUr', v_item_name_ur,
      'portion', v_portion,
      'unitPricePkr', v_portion_price + v_opt_delta,
      'quantity', v_qty,
      'lineTotalPkr', (v_portion_price + v_opt_delta) * v_qty,
      'specialInstructions', v_instr,
      'selectedOptions', v_opt_json
    ));
  end loop;

  if v_type = 'delivery' and v_settings.minimum_order_pkr > 0 and v_subtotal < v_settings.minimum_order_pkr then
    raise exception 'Minimum order for home delivery is Rs. %.', v_settings.minimum_order_pkr;
  end if;

  if v_type = 'delivery' then
    -- NULL means delivery charge is confirmed by the restaurant on WhatsApp (never invented).
    v_fee := v_settings.delivery_fee_pkr;
  else
    v_fee := 0;
  end if;
  v_total := v_subtotal + coalesce(v_fee, 0);

  for i in 1..40 loop
    v_order_number := 'AZ-' || lpad((floor(100000 + random() * 900000))::int::text, 6, '0');
    v_order_id := null;
    insert into al_aziz.orders (
      order_number, customer_name, customer_phone, order_type,
      delivery_address, delivery_area, delivery_instructions, customer_notes,
      subtotal_pkr, delivery_fee_pkr, total_pkr, status
    ) values (
      v_order_number, v_name, v_phone, v_type,
      v_address, nullif(v_area, ''), nullif(v_delivery_notes, ''), nullif(v_notes, ''),
      v_subtotal, v_fee, v_total, 'pending'
    )
    on conflict (order_number) do nothing
    returning id into v_order_id;
    exit when v_order_id is not null;
  end loop;

  if v_order_id is null then
    raise exception 'Could not allocate an order reference. Please try again.';
  end if;

  insert into al_aziz.order_items (
    order_id, menu_item_id, item_name_en_snapshot, item_name_ur_snapshot,
    portion, unit_price_pkr, quantity, line_total_pkr, special_instructions, selected_options
  )
  select
    v_order_id,
    x.menu_item_id,
    x.item_name_en_snapshot,
    x.item_name_ur_snapshot,
    x.portion,
    x.unit_price_pkr,
    x.quantity,
    x.line_total_pkr,
    x.special_instructions,
    x.selected_options
  from jsonb_to_recordset(v_lines_payload) as x(
    menu_item_id uuid,
    item_name_en_snapshot text,
    item_name_ur_snapshot text,
    portion text,
    unit_price_pkr integer,
    quantity integer,
    line_total_pkr integer,
    special_instructions text,
    selected_options jsonb
  );

  return jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'orderType', v_type,
    'subtotalPkr', v_subtotal,
    'deliveryFeePkr', v_fee,
    'totalPkr', v_total,
    'items', v_result_items
  );
end;
$$;

revoke all on function al_aziz.create_order(jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function al_aziz.create_order(jsonb, jsonb, text) to service_role;


-- Rendered for isolated PostgreSQL schema "al_aziz" (do not edit by hand).
create schema if not exists al_aziz;
grant usage on schema al_aziz to anon, authenticated, service_role;

-- Al Aziz Restaurant Sahiwal — Row Level Security & Least-Privilege Grants

alter table al_aziz.profiles enable row level security;
alter table al_aziz.menu_categories enable row level security;
alter table al_aziz.menu_items enable row level security;
alter table al_aziz.menu_item_prices enable row level security;
alter table al_aziz.menu_item_options enable row level security;
alter table al_aziz.restaurant_settings enable row level security;
alter table al_aziz.orders enable row level security;
alter table al_aziz.order_items enable row level security;
alter table al_aziz.admin_audit_logs enable row level security;
alter table al_aziz.order_rate_limits enable row level security;

revoke all on table al_aziz.profiles, al_aziz.menu_categories, al_aziz.menu_items,
  al_aziz.menu_item_prices, al_aziz.menu_item_options, al_aziz.restaurant_settings,
  al_aziz.orders, al_aziz.order_items, al_aziz.admin_audit_logs, al_aziz.order_rate_limits
  from anon, authenticated;

grant select on table al_aziz.menu_categories, al_aziz.menu_items,
  al_aziz.menu_item_prices, al_aziz.menu_item_options to anon, authenticated;
grant insert, update, delete on table al_aziz.menu_categories, al_aziz.menu_items,
  al_aziz.menu_item_prices, al_aziz.menu_item_options to authenticated;

grant select on table al_aziz.restaurant_settings to anon, authenticated;
grant update on table al_aziz.restaurant_settings to authenticated;

grant select, insert, update, delete on table al_aziz.profiles to authenticated;

-- Orders are created exclusively via the service_role-only create_order RPC.
-- Authenticated staff/admin may read and update per policy + field guard trigger.
grant select, update on table al_aziz.orders to authenticated;
grant select on table al_aziz.order_items to authenticated;
grant select on table al_aziz.admin_audit_logs to authenticated;

-- Categories
drop policy if exists "Public can view active categories" on al_aziz.menu_categories;
create policy "Public can view active categories"
  on al_aziz.menu_categories for select to anon, authenticated
  using (is_active = true or al_aziz.is_admin());

drop policy if exists "Admins can insert categories" on al_aziz.menu_categories;
create policy "Admins can insert categories"
  on al_aziz.menu_categories for insert to authenticated
  with check (al_aziz.is_admin());

drop policy if exists "Admins can update categories" on al_aziz.menu_categories;
create policy "Admins can update categories"
  on al_aziz.menu_categories for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

drop policy if exists "Admins can delete categories" on al_aziz.menu_categories;
create policy "Admins can delete categories"
  on al_aziz.menu_categories for delete to authenticated
  using (al_aziz.is_admin());

-- Menu items
drop policy if exists "Public can view available dishes" on al_aziz.menu_items;
create policy "Public can view available dishes"
  on al_aziz.menu_items for select to anon, authenticated
  using (is_available = true or al_aziz.is_admin());

drop policy if exists "Admins can insert dishes" on al_aziz.menu_items;
create policy "Admins can insert dishes"
  on al_aziz.menu_items for insert to authenticated
  with check (al_aziz.is_admin());

drop policy if exists "Admins can update dishes" on al_aziz.menu_items;
create policy "Admins can update dishes"
  on al_aziz.menu_items for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

drop policy if exists "Admins can delete dishes" on al_aziz.menu_items;
create policy "Admins can delete dishes"
  on al_aziz.menu_items for delete to authenticated
  using (al_aziz.is_admin());

-- Prices
drop policy if exists "Public can view active prices" on al_aziz.menu_item_prices;
create policy "Public can view active prices"
  on al_aziz.menu_item_prices for select to anon, authenticated
  using (is_available = true or al_aziz.is_admin());

drop policy if exists "Admins can insert prices" on al_aziz.menu_item_prices;
create policy "Admins can insert prices"
  on al_aziz.menu_item_prices for insert to authenticated
  with check (al_aziz.is_admin());

drop policy if exists "Admins can update prices" on al_aziz.menu_item_prices;
create policy "Admins can update prices"
  on al_aziz.menu_item_prices for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

drop policy if exists "Admins can delete prices" on al_aziz.menu_item_prices;
create policy "Admins can delete prices"
  on al_aziz.menu_item_prices for delete to authenticated
  using (al_aziz.is_admin());

-- Options
drop policy if exists "Public can view active options" on al_aziz.menu_item_options;
create policy "Public can view active options"
  on al_aziz.menu_item_options for select to anon, authenticated
  using (is_active = true or al_aziz.is_admin());

drop policy if exists "Admins can insert options" on al_aziz.menu_item_options;
create policy "Admins can insert options"
  on al_aziz.menu_item_options for insert to authenticated
  with check (al_aziz.is_admin());

drop policy if exists "Admins can update options" on al_aziz.menu_item_options;
create policy "Admins can update options"
  on al_aziz.menu_item_options for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

drop policy if exists "Admins can delete options" on al_aziz.menu_item_options;
create policy "Admins can delete options"
  on al_aziz.menu_item_options for delete to authenticated
  using (al_aziz.is_admin());

-- Restaurant settings (only public restaurant info lives in this row)
drop policy if exists "Public can view restaurant settings" on al_aziz.restaurant_settings;
create policy "Public can view restaurant settings"
  on al_aziz.restaurant_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update restaurant settings" on al_aziz.restaurant_settings;
create policy "Admins can update restaurant settings"
  on al_aziz.restaurant_settings for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

-- Profiles
drop policy if exists "Users can read own profile and admins read all" on al_aziz.profiles;
create policy "Users can read own profile and admins read all"
  on al_aziz.profiles for select to authenticated
  using (id = auth.uid() or al_aziz.is_admin());

drop policy if exists "Admins can insert profiles" on al_aziz.profiles;
create policy "Admins can insert profiles"
  on al_aziz.profiles for insert to authenticated
  with check (al_aziz.is_admin());

drop policy if exists "Admins can update profiles" on al_aziz.profiles;
create policy "Admins can update profiles"
  on al_aziz.profiles for update to authenticated
  using (al_aziz.is_admin()) with check (al_aziz.is_admin());

drop policy if exists "Admins can delete profiles" on al_aziz.profiles;
create policy "Admins can delete profiles"
  on al_aziz.profiles for delete to authenticated
  using (al_aziz.is_admin());

-- Orders (customers never read other customers' orders; only staff/admin read)
drop policy if exists "Staff and admins can view permitted orders" on al_aziz.orders;
create policy "Staff and admins can view permitted orders"
  on al_aziz.orders for select to authenticated
  using (
    al_aziz.is_admin()
    or (
      al_aziz.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  );

drop policy if exists "Staff and admins can update permitted orders" on al_aziz.orders;
create policy "Staff and admins can update permitted orders"
  on al_aziz.orders for update to authenticated
  using (
    al_aziz.is_admin()
    or (
      al_aziz.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  )
  with check (
    al_aziz.is_admin()
    or (
      al_aziz.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  );

-- Order items
drop policy if exists "Staff and admins can view order items" on al_aziz.order_items;
create policy "Staff and admins can view order items"
  on al_aziz.order_items for select to authenticated
  using (
    al_aziz.is_admin()
    or (
      al_aziz.is_staff_or_admin()
      and exists (
        select 1 from al_aziz.orders o
        where o.id = order_id and (o.assigned_to is null or o.assigned_to = auth.uid())
      )
    )
  );

-- Explicit grants for service_role (never exposed to browsers; bypasses RLS).
-- Needed for isolated custom schemas that do not inherit public's default privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on table al_aziz.profiles, al_aziz.menu_categories,
  al_aziz.menu_items, al_aziz.menu_item_prices, al_aziz.menu_item_options, al_aziz.restaurant_settings,
  al_aziz.orders, al_aziz.order_items, al_aziz.admin_audit_logs to service_role;
grant select, insert, update, delete on table al_aziz.order_rate_limits to service_role;

-- Trigger functions must never be directly callable as RPC endpoints.
revoke all on function al_aziz.guard_profile_admin_count() from public, anon, authenticated;
revoke all on function al_aziz.guard_order_staff_update() from public, anon, authenticated;
revoke all on function al_aziz.write_audit_log() from public, anon, authenticated;
revoke all on function al_aziz.set_updated_at() from public, anon, authenticated;

-- Audit logs (admin read only, immutable via API)
drop policy if exists "Admins can view audit logs" on al_aziz.admin_audit_logs;
create policy "Admins can view audit logs"
  on al_aziz.admin_audit_logs for select to authenticated
  using (al_aziz.is_admin());


-- Rendered for isolated PostgreSQL schema "al_aziz" (do not edit by hand).
create schema if not exists al_aziz;
grant usage on schema al_aziz to anon, authenticated, service_role;

-- Al Aziz Restaurant Sahiwal — Supabase Storage Buckets & Policies
-- 5 MB limit; JPG, PNG and WebP only; public read, admin-only writes via RLS.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'menu-images',
    'menu-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'restaurant-gallery',
    'restaurant-gallery',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'brand-assets',
    'brand-assets',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do nothing;

-- Public viewing of images in the three restaurant buckets only (never touches
-- any pre-existing buckets in a shared project).
drop policy if exists "al_aziz_public_read_restaurant_images" on storage.objects;
create policy "al_aziz_public_read_restaurant_images"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets'));

drop policy if exists "al_aziz_admin_upload_restaurant_images" on storage.objects;
create policy "al_aziz_admin_upload_restaurant_images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and al_aziz.is_admin()
  );

drop policy if exists "al_aziz_admin_update_restaurant_images" on storage.objects;
create policy "al_aziz_admin_update_restaurant_images"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and al_aziz.is_admin()
  )
  with check (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and al_aziz.is_admin()
  );

drop policy if exists "al_aziz_admin_delete_restaurant_images" on storage.objects;
create policy "al_aziz_admin_delete_restaurant_images"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and al_aziz.is_admin()
  );


-- Rendered for isolated PostgreSQL schema "al_aziz" (do not edit by hand).
create schema if not exists al_aziz;
grant usage on schema al_aziz to anon, authenticated, service_role;

-- Al Aziz Restaurant Sahiwal — Verified Menu Seed Data
-- Source: supplied reference menu data (9 categories, 68 dishes).
-- Prices are integer PKR taken verbatim from the supplied menu. Missing portions are NEVER invented.
-- Delivery fee defaults to NULL (confirmed on WhatsApp); minimum order = 0 (from reference CONFIG).

insert into al_aziz.menu_categories (id, name_en, name_ur, slug, description, sort_order, is_active) values
('10000000-0000-4000-8000-000000000001', 'Special Desi Murgh', 'اسپیشل دیسی مرغ', 'desi', 'Our signature: desi chicken cooked the Al Aziz way.', 10, true),
('10000000-0000-4000-8000-000000000002', 'Special Mutton', 'اسپیشل مٹن', 'mutton', 'Tender mutton karahi and specialities.', 20, true),
('10000000-0000-4000-8000-000000000003', 'Chicken Items', 'چکن آئٹم', 'chicken', 'Karahi and handi favourites, made to order.', 30, true),
('10000000-0000-4000-8000-000000000004', 'Beef Special', 'بیف اسپیشل', 'beef', 'Slow-cooked beef specials.', 40, true),
('10000000-0000-4000-8000-000000000005', 'BBQ', 'باربی کیو', 'bbq', 'Straight off the charcoal grill.', 50, true),
('10000000-0000-4000-8000-000000000006', 'Chicken Special', 'چکن اسپیشل', 'special', 'Crispy, fried and Chinese-style chicken.', 60, true),
('10000000-0000-4000-8000-000000000007', 'Rice & Soups', 'رائس', 'rice', 'Biryani, pulao, fried rice and soups.', 70, true),
('10000000-0000-4000-8000-000000000008', 'Tandoor', 'تندور', 'tandoor', 'Fresh from the tandoor.', 80, true),
('10000000-0000-4000-8000-000000000009', 'Drinks & Dessert', 'کولڈ ڈرنک', 'drinks', 'Cold drinks, chai and kheer.', 90, true)
on conflict (id) do nothing;

insert into al_aziz.menu_items (id, category_id, name_en, name_ur, description, image_path, is_available, is_featured, sort_order, badge) values
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Al Aziz Special Desi Murgh Karahi', 'العزیز اسپیشل دیسی مرغ کڑاہی', 'Our namesake: desi chicken in a rich, fragrant karahi.', '/images/dishes/desi-karahi.webp', true, true, 10, 'Bestseller'),
('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Special Desi Murgh Shorba', 'اسپیشل دیسی مرغ شوربا', 'Desi murgh simmered into a rich, comforting shorba.', '/images/dishes/desi-shorba.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Special Desi Murgh Shinwari', 'اسپیشل دیسی مرغ شنواری', 'Special desi murgh cooked in Shinwari-style karahi spices.', '/images/dishes/desi-karahi.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Desi Murgh Sulemani', 'دیسی مرغ سلیمانی', 'Desi murgh cooked Sulemani-style from our signature selection.', '/images/dishes/desi-karahi.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Al Aziz Special Mutton Karahi', 'العزیز اسپیشل مٹن کڑاہی', 'The mutton karahi families order for celebrations.', '/images/dishes/mutton-karahi.webp', true, true, 10, 'Popular'),
('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 'Special Mutton Shinwari', 'اسپیشل مٹن شنواری', 'Mutton karahi prepared in the classic Shinwari style.', '/images/dishes/mutton-karahi.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000002', 'Mutton Sulemani', 'مٹن سلیمانی', 'Mutton cooked Sulemani-style with savoury spices.', '/images/dishes/mutton-karahi.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', 'Mutton Shahjahani', 'مٹن شاہجہانی', 'Shahjahani mutton curry from our Special Mutton menu.', '/images/dishes/mutton-white.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000002', 'Mutton White Karahi', 'مٹن وائٹ کڑاہی', 'Creamy white mutton karahi with warming spices.', '/images/dishes/mutton-white.webp', true, false, 50, null),
('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000002', 'Mutton Kunna', 'مٹن کنہ', 'Traditional Punjabi mutton kunna in rich gravy.', '/images/dishes/mutton-karahi.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000002', 'Mutton Khabba', 'مٹن کھبا', 'Tangy, aromatic mutton khabba from our special menu.', '/images/dishes/mutton-white.webp', true, false, 70, null),
('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000002', 'Mutton Rosh', 'مٹن روش', 'Mutton rosh slow-cooked to tender perfection.', '/images/dishes/mutton-rosh.webp', true, false, 80, null),
('20000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000002', 'Mutton Raan', 'مٹن ران', 'Tender mutton raan roast served as a hearty portion.', '/images/dishes/mutton-rosh.webp', true, false, 90, null),
('20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000003', 'Al Aziz Special Chicken Karahi', 'العزیز اسپیشل چکن کڑاہی', 'Al Aziz Special Chicken Karahi, a signature dish from our menu.', '/images/dishes/desi-karahi.webp', true, false, 10, 'Bestseller'),
('20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000003', 'Chicken White Karahi', 'چکن وائٹ کڑاہی', 'Creamy chicken white karahi from our karahi favourites.', '/images/dishes/chicken-white.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000003', 'Chicken Hari Mirch', 'چکن ہری مرچ', 'Chicken cooked with fresh green chillies for extra heat.', '/images/dishes/chicken-jalfrezi.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000003', 'Chicken Cheese Ghotala', 'چکن چیز گھٹالہ', 'Rich chicken curry finished with a cheesy touch.', '/images/dishes/chicken-makhni.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000003', 'Chicken Jalfrezi', 'چکن جلفریزی', 'Chicken Jalfrezi tossed with peppers and aromatic spices.', '/images/dishes/chicken-jalfrezi.webp', true, false, 50, null),
('20000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000003', 'Bhuna Chicken', 'بھنا چکن', 'Bhuna-style chicken cooked down with thick masala.', '/images/dishes/desi-karahi.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000003', 'Chicken Makhni Handi', 'چکن مکھنی ہانڈی', 'Creamy makhni-style chicken handi from our kitchen.', '/images/dishes/chicken-makhni.webp', true, false, 70, null),
('20000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000003', 'Chicken Mughlai Handi', 'چکن مغلائی ہانڈی', 'Mild, aromatic Mughlai-style chicken handi.', '/images/dishes/chicken-white.webp', true, false, 80, null),
('20000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000003', 'Chicken Nawabi Handi', 'چکن نوابی ہانڈی', 'Nawabi-style chicken handi with a rich gravy.', '/images/dishes/chicken-white.webp', true, false, 90, null),
('20000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000003', 'Chicken Green Chilli Handi', 'چکن گرین چلی ہانڈی', 'Handi-style chicken curry with fresh green chillies.', '/images/dishes/chicken-jalfrezi.webp', true, false, 100, null),
('20000000-0000-4000-8000-000000000024', '10000000-0000-4000-8000-000000000003', 'Chicken Rajasthani Handi', 'چکن راجستھانی ہانڈی', 'Rajasthani-style chicken handi from our curry selection.', '/images/dishes/chicken-jalfrezi.webp', true, false, 110, null),
('20000000-0000-4000-8000-000000000025', '10000000-0000-4000-8000-000000000003', 'Chicken Chhajar', 'چکن ججر', 'Traditional chicken chhajar speciality from our menu.', '/images/dishes/desi-karahi.webp', true, false, 120, null),
('20000000-0000-4000-8000-000000000026', '10000000-0000-4000-8000-000000000003', 'Daal Makhni', 'دال مکھنی', 'Slow-cooked daal makhni in a creamy style.', '/images/dishes/daal.webp', true, false, 130, null),
('20000000-0000-4000-8000-000000000027', '10000000-0000-4000-8000-000000000003', 'Shahi Daal', 'شاہی دال', 'Shahi daal prepared rich and smooth.', '/images/dishes/daal.webp', true, false, 140, null),
('20000000-0000-4000-8000-000000000028', '10000000-0000-4000-8000-000000000004', 'Special Al Aziz Beef Karahi', 'اسپیشل العزیز بیف کڑاہی', 'Beef karahi with Al Aziz''s special flavour.', '/images/dishes/beef-karahi.webp', true, false, 10, null),
('20000000-0000-4000-8000-000000000029', '10000000-0000-4000-8000-000000000004', 'Beef Shinwari', 'بیف شنواری', 'Beef cooked Shinwari-style for a bold, savoury karahi.', '/images/dishes/beef-karahi.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000030', '10000000-0000-4000-8000-000000000004', 'Beef Sulemani', 'بیف سلیمانی', 'Beef Sulemani with balanced, savoury spices.', '/images/dishes/beef-karahi.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000004', 'Beef Kunna', 'بیف کنہ', 'Slow-cooked beef kunna in thick gravy.', '/images/dishes/beef-karahi.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000032', '10000000-0000-4000-8000-000000000005', 'Special Malai Boti', 'اسپیشل ملائی بوٹی', 'Creamy malai boti grilled over charcoal.', '/images/dishes/malai-boti.webp', true, true, 10, 'Must try'),
('20000000-0000-4000-8000-000000000033', '10000000-0000-4000-8000-000000000005', 'Special Kasturi Boti', 'اسپیشل کستوری بوٹی', 'Special kasturi boti grilled fresh from our BBQ kitchen.', '/images/dishes/boti-platter.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000034', '10000000-0000-4000-8000-000000000005', 'Chicken Tikka Boti', 'چکن تکہ بوٹی', 'Chicken boti marinated in tikka spices and grilled.', '/images/dishes/tikka-skewers.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000035', '10000000-0000-4000-8000-000000000005', 'Qalmi Tikka (4 pcs)', 'قلمی تکہ 4 پیس', 'Four-piece portion of grilled qalmi tikka.', '/images/dishes/tikka-boti.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000036', '10000000-0000-4000-8000-000000000005', 'Chicken Kabab', 'چکن کباب', 'Smoky chicken kababs off the coals.', '/images/dishes/seekh-kabab.webp', true, true, 50, null),
('20000000-0000-4000-8000-000000000037', '10000000-0000-4000-8000-000000000005', 'Chicken Reshmi Kabab', 'چکن ریشمی کباب', 'Soft, creamy chicken reshmi kababs from the grill.', '/images/dishes/malai-boti.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000038', '10000000-0000-4000-8000-000000000005', 'Chicken Cheese Kabab', 'چکن چیز کباب', 'Grilled chicken cheese kababs from our BBQ selection.', '/images/dishes/seekh-kabab.webp', true, false, 70, null),
('20000000-0000-4000-8000-000000000039', '10000000-0000-4000-8000-000000000005', 'Gola Kabab', 'گولہ کباب', 'Round-shaped gola kababs from our charcoal grill.', '/images/dishes/gola-kabab.webp', true, false, 80, null),
('20000000-0000-4000-8000-000000000040', '10000000-0000-4000-8000-000000000005', 'Chicken Leg Piece', 'چکن لیگ پیس', 'Charcoal-grilled chicken leg piece.', '/images/dishes/tikka-boti.webp', true, false, 90, null),
('20000000-0000-4000-8000-000000000041', '10000000-0000-4000-8000-000000000005', 'Chicken Chest Piece', 'چکن چیسٹ پیس', 'Charcoal-grilled chicken chest piece.', '/images/dishes/tikka-boti.webp', true, false, 100, null),
('20000000-0000-4000-8000-000000000042', '10000000-0000-4000-8000-000000000006', 'Chicken Dhaka', 'چکن ڈھاکہ', 'Crispy fried Chicken Dhaka from our Chicken Special menu.', '/images/dishes/crispy-chicken-pieces.webp', true, false, 10, null),
('20000000-0000-4000-8000-000000000043', '10000000-0000-4000-8000-000000000006', 'Chicken Pakora', 'چکن پکوڑہ', 'Golden, crunchy battered chicken pakoras.', '/images/dishes/pakora.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000044', '10000000-0000-4000-8000-000000000006', 'Butterfly Chicken', 'بٹر فلائی چکن', 'Crispy breaded boneless butterfly chicken.', '/images/dishes/crispy-tenders.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000045', '10000000-0000-4000-8000-000000000006', 'Drumsticks (4 pcs)', 'ڈرم اسٹک 4 پیس', 'Four golden-fried chicken drumsticks.', '/images/dishes/drumsticks.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000046', '10000000-0000-4000-8000-000000000006', 'Chicken Chilli Dry', 'چکن چلی ڈرائی', 'Chicken tossed in savoury sauce with peppers and green chillies.', '/images/dishes/chilli-dry.webp', true, false, 50, null),
('20000000-0000-4000-8000-000000000047', '10000000-0000-4000-8000-000000000006', 'Jumbo Chicken', 'جمبو چکن', 'Hearty portion of our crispy Jumbo Chicken special.', '/images/dishes/crispy-chicken-pieces.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000048', '10000000-0000-4000-8000-000000000007', 'Chicken Biryani', 'چکن بریانی', 'Layered rice with chicken and whole spices.', '/images/dishes/biryani-photo.webp', true, true, 10, 'Popular'),
('20000000-0000-4000-8000-000000000049', '10000000-0000-4000-8000-000000000007', 'Kabuli Pulao', 'قابلی پلاؤ', 'Aromatic Kabuli pulao with rice and tender meat.', '/images/dishes/pulao.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000050', '10000000-0000-4000-8000-000000000007', 'Chicken Fried Rice', 'چکن فرائیڈ رائس', 'Wok-tossed fried rice with chicken.', '/images/dishes/fried-rice.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000051', '10000000-0000-4000-8000-000000000007', 'Chicken Masala Rice', 'چکن مصالحہ رائس', 'Rice tossed in savoury masala spices with chicken.', '/images/dishes/fried-rice.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000052', '10000000-0000-4000-8000-000000000007', 'Egg Fried Rice', 'ایگ فرائیڈ رائس', 'Classic egg fried rice from our rice kitchen.', '/images/dishes/fried-rice.webp', true, false, 50, null),
('20000000-0000-4000-8000-000000000053', '10000000-0000-4000-8000-000000000007', 'Vegetable Rice', 'ویجیٹیبل رائس', 'Fried rice tossed with assorted vegetables.', '/images/dishes/fried-rice.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000054', '10000000-0000-4000-8000-000000000007', 'Chicken Manchurian', 'چکن منچورین', 'Saucy Indo-Chinese chicken Manchurian.', '/images/dishes/manchurian.webp', true, false, 70, null),
('20000000-0000-4000-8000-000000000055', '10000000-0000-4000-8000-000000000007', 'Hot & Sour Soup', 'ہاٹ اینڈ ساور سوپ', 'Tangy, peppery hot & sour soup.', '/images/dishes/hot-sour-soup.webp', true, false, 80, null),
('20000000-0000-4000-8000-000000000056', '10000000-0000-4000-8000-000000000007', 'Chicken Corn Soup', 'چکن کارن سوپ', 'Mild, silky chicken and sweet corn soup.', '/images/dishes/corn-soup.webp', true, false, 90, null),
('20000000-0000-4000-8000-000000000057', '10000000-0000-4000-8000-000000000008', 'Special Roghni Naan', 'اسپیشل روغنی نان', 'Soft roghni naan baked fresh in our tandoor.', '/images/dishes/naan-photo.webp', true, false, 10, null),
('20000000-0000-4000-8000-000000000058', '10000000-0000-4000-8000-000000000008', 'Garlic Naan', 'گارلک نان', 'Soft tandoor naan with butter and garlic.', '/images/dishes/naan-photo.webp', true, true, 20, null),
('20000000-0000-4000-8000-000000000059', '10000000-0000-4000-8000-000000000008', 'Tandoori Paratha', 'تندوری پراٹھا', 'Flaky, layered paratha fresh from our tandoor.', '/images/dishes/paratha.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000060', '10000000-0000-4000-8000-000000000008', 'Roti per head + Raita + Salad', 'روٹی پر ہیڈ + رائتہ + سلاد', 'Fresh roti per guest, served with raita and salad.', '/images/dishes/roti-meal.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000061', '10000000-0000-4000-8000-000000000009', 'Al Aziz Special Mint Margarita', 'العزیز اسپیشل منٹ مارگریٹا', 'Chilled special mint margarita from our drinks menu.', '/images/dishes/mint-margarita.webp', true, false, 10, null),
('20000000-0000-4000-8000-000000000062', '10000000-0000-4000-8000-000000000009', 'Fresh Lime', 'فریش لائم', 'Fresh lime drink served chilled.', '/images/dishes/fresh-lime.webp', true, false, 20, null),
('20000000-0000-4000-8000-000000000063', '10000000-0000-4000-8000-000000000009', 'Regular Drink', 'ریگولر ڈرنک', 'Regular cold drink to complete your meal.', '/images/dishes/cola-glass.webp', true, false, 30, null),
('20000000-0000-4000-8000-000000000064', '10000000-0000-4000-8000-000000000009', 'Tin Pack', 'ٹن پیک', 'Chilled tin pack cold drink.', '/images/dishes/cola-can.webp', true, false, 40, null),
('20000000-0000-4000-8000-000000000065', '10000000-0000-4000-8000-000000000009', '1.5 Litre Drink', '1.5 لیٹر ڈرنک', '1.5 litre cold drink bottle.', '/images/dishes/cola-bottle.webp', true, false, 50, null),
('20000000-0000-4000-8000-000000000066', '10000000-0000-4000-8000-000000000009', '1.5 Litre Mineral Water', '1.5 لیٹر منرل واٹر', '1.5 litre bottle of mineral water.', '/images/dishes/water.webp', true, false, 60, null),
('20000000-0000-4000-8000-000000000067', '10000000-0000-4000-8000-000000000009', 'Special Chai', 'اسپیشل چائے', 'Our special house chai.', '/images/dishes/chai.webp', true, false, 70, null),
('20000000-0000-4000-8000-000000000068', '10000000-0000-4000-8000-000000000009', 'Special Kheer', 'اسپیشل کھیر', 'Creamy special kheer to finish on a sweet note.', '/images/dishes/kheer.webp', true, false, 80, null)
on conflict (id) do nothing;

insert into al_aziz.menu_item_prices (menu_item_id, portion, price_pkr, is_available) values
('20000000-0000-4000-8000-000000000001', 'half', 1900, true),
('20000000-0000-4000-8000-000000000001', 'full', 3700, true),
('20000000-0000-4000-8000-000000000002', 'half', 1900, true),
('20000000-0000-4000-8000-000000000002', 'full', 3700, true),
('20000000-0000-4000-8000-000000000003', 'half', 2000, true),
('20000000-0000-4000-8000-000000000003', 'full', 3900, true),
('20000000-0000-4000-8000-000000000004', 'half', 2000, true),
('20000000-0000-4000-8000-000000000004', 'full', 3900, true),
('20000000-0000-4000-8000-000000000005', 'half', 1900, true),
('20000000-0000-4000-8000-000000000005', 'full', 3700, true),
('20000000-0000-4000-8000-000000000006', 'half', 2000, true),
('20000000-0000-4000-8000-000000000006', 'full', 3900, true),
('20000000-0000-4000-8000-000000000007', 'half', 2000, true),
('20000000-0000-4000-8000-000000000007', 'full', 3900, true),
('20000000-0000-4000-8000-000000000008', 'half', 1950, true),
('20000000-0000-4000-8000-000000000008', 'full', 3800, true),
('20000000-0000-4000-8000-000000000009', 'half', 1950, true),
('20000000-0000-4000-8000-000000000009', 'full', 3800, true),
('20000000-0000-4000-8000-000000000010', 'half', 1950, true),
('20000000-0000-4000-8000-000000000010', 'full', 3800, true),
('20000000-0000-4000-8000-000000000011', 'half', 1950, true),
('20000000-0000-4000-8000-000000000011', 'full', 3800, true),
('20000000-0000-4000-8000-000000000012', 'single', 4100, true),
('20000000-0000-4000-8000-000000000013', 'single', 4300, true),
('20000000-0000-4000-8000-000000000014', 'half', 1150, true),
('20000000-0000-4000-8000-000000000014', 'full', 2200, true),
('20000000-0000-4000-8000-000000000015', 'half', 1200, true),
('20000000-0000-4000-8000-000000000015', 'full', 2300, true),
('20000000-0000-4000-8000-000000000016', 'half', 1200, true),
('20000000-0000-4000-8000-000000000016', 'full', 2300, true),
('20000000-0000-4000-8000-000000000017', 'half', 1100, true),
('20000000-0000-4000-8000-000000000017', 'full', 1950, true),
('20000000-0000-4000-8000-000000000018', 'single', 1300, true),
('20000000-0000-4000-8000-000000000019', 'half', 1000, true),
('20000000-0000-4000-8000-000000000019', 'full', 1900, true),
('20000000-0000-4000-8000-000000000020', 'half', 1050, true),
('20000000-0000-4000-8000-000000000020', 'full', 1950, true),
('20000000-0000-4000-8000-000000000021', 'half', 1050, true),
('20000000-0000-4000-8000-000000000021', 'full', 1950, true),
('20000000-0000-4000-8000-000000000022', 'half', 1050, true),
('20000000-0000-4000-8000-000000000022', 'full', 1950, true),
('20000000-0000-4000-8000-000000000023', 'half', 1050, true),
('20000000-0000-4000-8000-000000000023', 'full', 1950, true),
('20000000-0000-4000-8000-000000000024', 'half', 1050, true),
('20000000-0000-4000-8000-000000000024', 'full', 1950, true),
('20000000-0000-4000-8000-000000000025', 'single', 1300, true),
('20000000-0000-4000-8000-000000000026', 'single', 400, true),
('20000000-0000-4000-8000-000000000027', 'single', 650, true),
('20000000-0000-4000-8000-000000000028', 'half', 1400, true),
('20000000-0000-4000-8000-000000000028', 'full', 2700, true),
('20000000-0000-4000-8000-000000000029', 'half', 1500, true),
('20000000-0000-4000-8000-000000000029', 'full', 2900, true),
('20000000-0000-4000-8000-000000000030', 'half', 1500, true),
('20000000-0000-4000-8000-000000000030', 'full', 2900, true),
('20000000-0000-4000-8000-000000000031', 'half', 1500, true),
('20000000-0000-4000-8000-000000000031', 'full', 2900, true),
('20000000-0000-4000-8000-000000000032', 'half', 1000, true),
('20000000-0000-4000-8000-000000000032', 'full', 1900, true),
('20000000-0000-4000-8000-000000000033', 'half', 1100, true),
('20000000-0000-4000-8000-000000000033', 'full', 2000, true),
('20000000-0000-4000-8000-000000000034', 'half', 850, true),
('20000000-0000-4000-8000-000000000034', 'full', 1600, true),
('20000000-0000-4000-8000-000000000035', 'single', 800, true),
('20000000-0000-4000-8000-000000000036', 'half', 800, true),
('20000000-0000-4000-8000-000000000036', 'full', 1550, true),
('20000000-0000-4000-8000-000000000037', 'half', 1100, true),
('20000000-0000-4000-8000-000000000037', 'full', 1950, true),
('20000000-0000-4000-8000-000000000038', 'half', 1100, true),
('20000000-0000-4000-8000-000000000038', 'full', 1950, true),
('20000000-0000-4000-8000-000000000039', 'single', 1550, true),
('20000000-0000-4000-8000-000000000040', 'single', 380, true),
('20000000-0000-4000-8000-000000000041', 'single', 400, true),
('20000000-0000-4000-8000-000000000042', 'single', 1250, true),
('20000000-0000-4000-8000-000000000043', 'half', 700, true),
('20000000-0000-4000-8000-000000000043', 'full', 1400, true),
('20000000-0000-4000-8000-000000000044', 'single', 1250, true),
('20000000-0000-4000-8000-000000000045', 'single', 1150, true),
('20000000-0000-4000-8000-000000000046', 'half', 800, true),
('20000000-0000-4000-8000-000000000046', 'full', 1500, true),
('20000000-0000-4000-8000-000000000047', 'single', 1399, true),
('20000000-0000-4000-8000-000000000048', 'single', 800, true),
('20000000-0000-4000-8000-000000000049', 'single', 1950, true),
('20000000-0000-4000-8000-000000000050', 'single', 900, true),
('20000000-0000-4000-8000-000000000051', 'single', 900, true),
('20000000-0000-4000-8000-000000000052', 'single', 850, true),
('20000000-0000-4000-8000-000000000053', 'single', 850, true),
('20000000-0000-4000-8000-000000000054', 'single', 1400, true),
('20000000-0000-4000-8000-000000000055', 'single', 900, true),
('20000000-0000-4000-8000-000000000056', 'single', 900, true),
('20000000-0000-4000-8000-000000000057', 'single', 90, true),
('20000000-0000-4000-8000-000000000058', 'single', 130, true),
('20000000-0000-4000-8000-000000000059', 'single', 100, true),
('20000000-0000-4000-8000-000000000060', 'single', 170, true),
('20000000-0000-4000-8000-000000000061', 'single', 200, true),
('20000000-0000-4000-8000-000000000062', 'single', 150, true),
('20000000-0000-4000-8000-000000000063', 'single', 70, true),
('20000000-0000-4000-8000-000000000064', 'single', 120, true),
('20000000-0000-4000-8000-000000000065', 'single', 210, true),
('20000000-0000-4000-8000-000000000066', 'single', 120, true),
('20000000-0000-4000-8000-000000000067', 'single', 120, true),
('20000000-0000-4000-8000-000000000068', 'single', 200, true)
on conflict (menu_item_id, portion) do nothing;

insert into al_aziz.restaurant_settings
  (id, restaurant_name_ur, phone_primary, phone_secondary, whatsapp_number, address, opening_hours, delivery_enabled, delivery_fee_pkr, minimum_order_pkr)
values
  ('30000000-0000-4000-8000-000000000001', 'العزیز ریسٹورنٹ ساہیوال', '+923196526413', '+923026999154', '923196526413', 'Near Royal Crystal Marquee, Multan Road, Sahiwal', 'Open daily · 12:00 PM – 12:00 AM', true, null, 0)
on conflict (id) do nothing;
-- Al Aziz Restaurant Sahiwal — Initial Schema
-- Canonical migration for a dedicated Supabase project (public schema).
-- All monetary values are integer Pakistani Rupees (PKR). Never floats.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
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

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories (id) on delete restrict,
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

create index if not exists idx_menu_items_category on public.menu_items (category_id, sort_order);
create index if not exists idx_menu_items_available on public.menu_items (is_available) where is_available = true;
create index if not exists idx_menu_items_featured on public.menu_items (is_featured) where is_featured = true;

create table if not exists public.menu_item_prices (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  portion text not null check (portion in ('half', 'full', 'single')),
  price_pkr integer not null check (price_pkr > 0 and price_pkr <= 10000000),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_menu_item_price_portion unique (menu_item_id, portion)
);

create index if not exists idx_menu_item_prices_item on public.menu_item_prices (menu_item_id) where is_available = true;

create table if not exists public.menu_item_options (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  option_group text not null check (char_length(btrim(option_group)) > 0),
  option_name text not null check (char_length(btrim(option_name)) > 0),
  price_delta_pkr integer not null default 0 check (price_delta_pkr >= 0 and price_delta_pkr <= 1000000),
  is_required boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_menu_item_option unique (menu_item_id, option_group, option_name)
);

create index if not exists idx_menu_item_options_item on public.menu_item_options (menu_item_id) where is_active = true;

create table if not exists public.restaurant_settings (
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

create table if not exists public.orders (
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
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_delivery_address_required check (
    order_type <> 'delivery' or (delivery_address is not null and char_length(btrim(delivery_address)) >= 8)
  )
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_assigned_to on public.orders (assigned_to) where assigned_to is not null;
create index if not exists idx_orders_customer_phone on public.orders (customer_phone);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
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

create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_menu_item on public.order_items (menu_item_id) where menu_item_id is not null;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_entity on public.admin_audit_logs (entity_type, entity_id);

-- Internal helper table for atomic database-backed order rate limiting (no API grants).
create table if not exists public.order_rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);
alter table public.order_rate_limits enable row level security;

-- Timestamp maintenance -------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_categories_updated on public.menu_categories;
create trigger trg_menu_categories_updated
  before update on public.menu_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_items_updated on public.menu_items;
create trigger trg_menu_items_updated
  before update on public.menu_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_item_prices_updated on public.menu_item_prices;
create trigger trg_menu_item_prices_updated
  before update on public.menu_item_prices
  for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_item_options_updated on public.menu_item_options;
create trigger trg_menu_item_options_updated
  before update on public.menu_item_options
  for each row execute function public.set_updated_at();

drop trigger if exists trg_restaurant_settings_updated on public.restaurant_settings;
create trigger trg_restaurant_settings_updated
  before update on public.restaurant_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Role helpers (SECURITY DEFINER so RLS policies never recurse on profiles) -----
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'staff')
  );
$$;

grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_staff_or_admin() to anon, authenticated, service_role;

-- Protect against removing the last admin and restrict staff order field edits --
create or replace function public.guard_profile_admin_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role is distinct from 'admin') then
    if not exists (
      select 1 from public.profiles p where p.role = 'admin' and p.id <> old.id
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

drop trigger if exists trg_profiles_guard_admin on public.profiles;
create trigger trg_profiles_guard_admin
  before update or delete on public.profiles
  for each row execute function public.guard_profile_admin_count();

create or replace function public.guard_order_staff_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Service role, database admins and verified restaurant admins may edit freely.
  if public.is_admin() or auth.role() = 'service_role' or auth.uid() is null then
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

drop trigger if exists trg_orders_staff_guard on public.orders;
create trigger trg_orders_staff_guard
  before update on public.orders
  for each row execute function public.guard_order_staff_update();

-- Immutable audit logging for menu, prices, settings and order status -----------
create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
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

  insert into public.admin_audit_logs (actor_user_id, action, entity_type, entity_id, details)
  values (auth.uid(), v_action, tg_table_name, v_entity_id, v_details);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists trg_audit_categories on public.menu_categories;
create trigger trg_audit_categories after insert or update or delete on public.menu_categories
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_menu_items on public.menu_items;
create trigger trg_audit_menu_items after insert or update or delete on public.menu_items
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_menu_prices on public.menu_item_prices;
create trigger trg_audit_menu_prices after insert or update or delete on public.menu_item_prices
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_settings on public.restaurant_settings;
create trigger trg_audit_settings after insert or update on public.restaurant_settings
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_orders on public.orders;
create trigger trg_audit_orders after insert or update on public.orders
  for each row execute function public.write_audit_log();

-- Atomic server-side order creation --------------------------------------------
-- Executable ONLY by service_role (invoked from /api/orders after Zod validation).
-- Re-validates availability, portion availability, options, minimum order, delivery
-- status and rate limits inside PostgreSQL, recomputes all prices in integer PKR,
-- allocates a unique AZ-XXXXXX reference and snapshots item names and prices.
create or replace function public.create_order(
  p_customer jsonb,
  p_items jsonb,
  p_client_ip text default 'unknown'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.restaurant_settings%rowtype;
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
    delete from public.order_rate_limits where reset_at < now() - interval '1 hour';
  end if;

  v_rate_key := 'ip:' || v_ip;
  insert into public.order_rate_limits as rl (key, count, reset_at)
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
  insert into public.order_rate_limits as rl (key, count, reset_at)
  values (v_rate_key, 1, now() + interval '10 minutes')
  on conflict (key) do update
    set count = case when rl.reset_at <= now() then 1 else rl.count + 1 end,
        reset_at = case when rl.reset_at <= now() then now() + interval '10 minutes' else rl.reset_at end
  returning rl.count into v_rate_count;
  if v_rate_count > 5 then
    raise exception 'Too many orders for this phone number. Please contact the restaurant directly.';
  end if;

  select s.* into v_settings from public.restaurant_settings s order by s.created_at asc limit 1 for share;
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
    from public.menu_items mi
    join public.menu_categories mc on mc.id = mi.category_id
    where mi.id = v_item_id and mi.is_available = true and mc.is_active = true;
    if not found then
      raise exception 'One of the dishes in your cart is no longer available.';
    end if;

    select p.price_pkr into v_portion_price
    from public.menu_item_prices p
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
      from public.menu_item_options mo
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
      from public.menu_item_options mo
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
    insert into public.orders (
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

  insert into public.order_items (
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

revoke all on function public.create_order(jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb, text) to service_role;

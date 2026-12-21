-- Al Aziz Restaurant Sahiwal — Row Level Security & Least-Privilege Grants

alter table public.profiles enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_prices enable row level security;
alter table public.menu_item_options enable row level security;
alter table public.restaurant_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.order_rate_limits enable row level security;

revoke all on table public.profiles, public.menu_categories, public.menu_items,
  public.menu_item_prices, public.menu_item_options, public.restaurant_settings,
  public.orders, public.order_items, public.admin_audit_logs, public.order_rate_limits
  from anon, authenticated;

grant select on table public.menu_categories, public.menu_items,
  public.menu_item_prices, public.menu_item_options to anon, authenticated;
grant insert, update, delete on table public.menu_categories, public.menu_items,
  public.menu_item_prices, public.menu_item_options to authenticated;

grant select on table public.restaurant_settings to anon, authenticated;
grant update on table public.restaurant_settings to authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;

-- Orders are created exclusively via the service_role-only create_order RPC.
-- Authenticated staff/admin may read and update per policy + field guard trigger.
grant select, update on table public.orders to authenticated;
grant select on table public.order_items to authenticated;
grant select on table public.admin_audit_logs to authenticated;

-- Categories
drop policy if exists "Public can view active categories" on public.menu_categories;
create policy "Public can view active categories"
  on public.menu_categories for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Admins can insert categories" on public.menu_categories;
create policy "Admins can insert categories"
  on public.menu_categories for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.menu_categories;
create policy "Admins can update categories"
  on public.menu_categories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.menu_categories;
create policy "Admins can delete categories"
  on public.menu_categories for delete to authenticated
  using (public.is_admin());

-- Menu items
drop policy if exists "Public can view available dishes" on public.menu_items;
create policy "Public can view available dishes"
  on public.menu_items for select to anon, authenticated
  using (is_available = true or public.is_admin());

drop policy if exists "Admins can insert dishes" on public.menu_items;
create policy "Admins can insert dishes"
  on public.menu_items for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update dishes" on public.menu_items;
create policy "Admins can update dishes"
  on public.menu_items for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete dishes" on public.menu_items;
create policy "Admins can delete dishes"
  on public.menu_items for delete to authenticated
  using (public.is_admin());

-- Prices
drop policy if exists "Public can view active prices" on public.menu_item_prices;
create policy "Public can view active prices"
  on public.menu_item_prices for select to anon, authenticated
  using (is_available = true or public.is_admin());

drop policy if exists "Admins can insert prices" on public.menu_item_prices;
create policy "Admins can insert prices"
  on public.menu_item_prices for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update prices" on public.menu_item_prices;
create policy "Admins can update prices"
  on public.menu_item_prices for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete prices" on public.menu_item_prices;
create policy "Admins can delete prices"
  on public.menu_item_prices for delete to authenticated
  using (public.is_admin());

-- Options
drop policy if exists "Public can view active options" on public.menu_item_options;
create policy "Public can view active options"
  on public.menu_item_options for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Admins can insert options" on public.menu_item_options;
create policy "Admins can insert options"
  on public.menu_item_options for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update options" on public.menu_item_options;
create policy "Admins can update options"
  on public.menu_item_options for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete options" on public.menu_item_options;
create policy "Admins can delete options"
  on public.menu_item_options for delete to authenticated
  using (public.is_admin());

-- Restaurant settings (only public restaurant info lives in this row)
drop policy if exists "Public can view restaurant settings" on public.restaurant_settings;
create policy "Public can view restaurant settings"
  on public.restaurant_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update restaurant settings" on public.restaurant_settings;
create policy "Admins can update restaurant settings"
  on public.restaurant_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Profiles
drop policy if exists "Users can read own profile and admins read all" on public.profiles;
create policy "Users can read own profile and admins read all"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "Admins can insert profiles" on public.profiles;
create policy "Admins can insert profiles"
  on public.profiles for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete profiles" on public.profiles;
create policy "Admins can delete profiles"
  on public.profiles for delete to authenticated
  using (public.is_admin());

-- Orders (customers never read other customers' orders; only staff/admin read)
drop policy if exists "Staff and admins can view permitted orders" on public.orders;
create policy "Staff and admins can view permitted orders"
  on public.orders for select to authenticated
  using (
    public.is_admin()
    or (
      public.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  );

drop policy if exists "Staff and admins can update permitted orders" on public.orders;
create policy "Staff and admins can update permitted orders"
  on public.orders for update to authenticated
  using (
    public.is_admin()
    or (
      public.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_staff_or_admin()
      and (assigned_to is null or assigned_to = auth.uid())
    )
  );

-- Order items
drop policy if exists "Staff and admins can view order items" on public.order_items;
create policy "Staff and admins can view order items"
  on public.order_items for select to authenticated
  using (
    public.is_admin()
    or (
      public.is_staff_or_admin()
      and exists (
        select 1 from public.orders o
        where o.id = order_id and (o.assigned_to is null or o.assigned_to = auth.uid())
      )
    )
  );

-- Explicit grants for service_role (never exposed to browsers; bypasses RLS).
-- Needed for isolated custom schemas that do not inherit public's default privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.profiles, public.menu_categories,
  public.menu_items, public.menu_item_prices, public.menu_item_options, public.restaurant_settings,
  public.orders, public.order_items, public.admin_audit_logs to service_role;
grant select, insert, update, delete on table public.order_rate_limits to service_role;

-- Trigger functions must never be directly callable as RPC endpoints.
revoke all on function public.guard_profile_admin_count() from public, anon, authenticated;
revoke all on function public.guard_order_staff_update() from public, anon, authenticated;
revoke all on function public.write_audit_log() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- Audit logs (admin read only, immutable via API)
drop policy if exists "Admins can view audit logs" on public.admin_audit_logs;
create policy "Admins can view audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_admin());

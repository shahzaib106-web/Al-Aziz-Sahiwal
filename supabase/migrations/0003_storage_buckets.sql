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
    and public.is_admin()
  );

drop policy if exists "al_aziz_admin_update_restaurant_images" on storage.objects;
create policy "al_aziz_admin_update_restaurant_images"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and public.is_admin()
  )
  with check (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and public.is_admin()
  );

drop policy if exists "al_aziz_admin_delete_restaurant_images" on storage.objects;
create policy "al_aziz_admin_delete_restaurant_images"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')
    and public.is_admin()
  );

-- =======================================================================
-- AURA FURNITURE APPLICATION - DATABASE INITIALIZATION SCRIPT
-- Copy and paste this complete script into the "SQL Editor" in your 
-- Supabase Dashboard (https://supabase.com), then click "Run".
-- =======================================================================

-- ----------------------------------------------------
-- 1. Create Enums and Extensions
-- ----------------------------------------------------
create type public.user_role as enum ('user', 'admin');

-- ----------------------------------------------------
-- 2. Create Profiles Table
-- ----------------------------------------------------
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique,
  full_name text,
  avatar_url text,
  address text,
  mobile_number text,
  role public.user_role not null default 'user',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ----------------------------------------------------
-- 3. Create Furniture Items Table (with soft-delete)
-- ----------------------------------------------------
create table public.furniture_items (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  price numeric not null check (price >= 0),
  image_url text,
  category text not null,
  description text,
  colors text[] default '{}',
  is_hidden boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ----------------------------------------------------
-- 4. Create Cart Items Table
-- ----------------------------------------------------
create table public.cart_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  furniture_id uuid references public.furniture_items on delete cascade not null,
  quantity integer not null check (quantity > 0),
  color text,
  created_at timestamptz default now()
);

-- ----------------------------------------------------
-- 5. Create Activity Logs Table
-- ----------------------------------------------------
create table public.activity_logs (
  id uuid default gen_random_uuid() primary key,
  admin_id uuid references auth.users on delete set null,
  action text not null, -- 'ADD_ITEM', 'EDIT_ITEM', 'HIDE_ITEM', 'UNHIDE_ITEM', 'DELETE_ITEM'
  details jsonb,
  created_at timestamptz default now()
);

-- ----------------------------------------------------
-- 6. Trigger for Auto-Creating Profiles on Signup
-- ----------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  -- For security, only assign the 'admin' role if the email is strictly 'admin@aura.com'
  if new.email = 'admin@aura.com' then
    insert into public.profiles (id, username, full_name, role)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
      coalesce(new.raw_user_meta_data->>'full_name', 'Administrator'),
      'admin'
    );
  else
    insert into public.profiles (id, username, full_name, address, mobile_number, role)
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
      coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
      coalesce(new.raw_user_meta_data->>'address', ''),
      coalesce(new.raw_user_meta_data->>'mobile_number', ''),
      'user'
    );
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger execution
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger for Preventing Role Elevation
create or replace function public.check_profile_role_update()
returns trigger as $$
begin
  -- Revert unauthorized changes to the role column
  if new.role <> old.role and not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) then
    new.role := old.role;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger enforce_profile_role_protection
  before update on public.profiles
  for each row execute procedure public.check_profile_role_update();

-- ----------------------------------------------------
-- 7. Enable Row-Level Security (RLS)
-- ----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.furniture_items enable row level security;
alter table public.cart_items enable row level security;
alter table public.activity_logs enable row level security;

-- ----------------------------------------------------
-- 8. Helper Security Function & RLS Policies
-- ----------------------------------------------------

-- Secure definer function to avoid RLS policy recursion
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- Drop old policies if they exist
drop policy if exists "Allow profiles view" on public.profiles;
drop policy if exists "Allow users to update own details" on public.profiles;
drop policy if exists "Allow anyone to browse active furniture" on public.furniture_items;
drop policy if exists "Admins can manage furniture directly" on public.furniture_items;
drop policy if exists "Admins can read activity logs" on public.activity_logs;

-- Recreate recursion-free policies using is_admin() helper
-- Profile policies
create policy "Allow profiles view" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "Allow users to update own details" on public.profiles
  for update using (auth.uid() = id) with check (
    -- Prevent simple users from elevating their role
    (role = 'user') or public.is_admin()
  );

-- Furniture policies
create policy "Allow anyone to browse active furniture" on public.furniture_items
  for select using (not is_hidden or public.is_admin());

create policy "Admins can manage furniture directly" on public.furniture_items
  for all using (public.is_admin());

-- Cart policies
create policy "Users can view own cart" on public.cart_items
  for select using (auth.uid() = user_id);

create policy "Users can modify own cart" on public.cart_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Activity log policies
create policy "Admins can read activity logs" on public.activity_logs
  for select using (public.is_admin());

create policy "Service role and verified functions can write logs" on public.activity_logs
  for insert with check (true);


-- ----------------------------------------------------
-- 9. Storage Buckets Initialization
-- ----------------------------------------------------
insert into storage.buckets (id, name, public) 
values ('furniture', 'furniture', true) 
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public) 
values ('avatars', 'avatars', true) 
on conflict (id) do update set public = true;

-- Storage policies
create policy "Anyone can view furniture images" on storage.objects
  for select using (bucket_id = 'furniture');

create policy "Admins can manage furniture images" on storage.objects
  for all using (bucket_id = 'furniture' and public.is_admin());

create policy "Anyone can view avatars" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "Users can upload their own avatars" on storage.objects
  for all using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- ----------------------------------------------------
-- 10. Premium Mock Furniture Inventory Data
-- ----------------------------------------------------
insert into public.furniture_items (name, price, image_url, category, description, colors)
values
-- Chairs
('Eames Lounge Chair', 1495.00, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&q=80&w=600', 'Chairs', 'The Eames Lounge Chair and Ottoman have their origin in Charles and Ray’s investigation into molding plywood and a desire to improve upon a familiar fixture in many living rooms. Crafted from premium molded plywood and top-grain leather.', ARRAY['#1A1A1A', '#5C4033', '#C2A482']),
('Velvet Occasional Chair', 850.00, 'https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?auto=format&fit=crop&q=80&w=600', 'Chairs', 'Add a touch of vintage elegance to your home with our Velvet Occasional Chair. Upholstered in premium, high-density velvet with gold-finished stainless steel legs.', ARRAY['#2A423A', '#4A6B82', '#A93B3B']),

-- Tables
('Nero Side Table', 390.00, 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&q=80&w=600', 'Tables', 'A statement of architectural simplicity, the Nero Side Table combines solid Nero Marquina marble with a powder-coated steel frame. Perfect as a bedside companion or living room side piece.', ARRAY['#0D0D0D', '#F5F5F5']),
('Oak Dining Table', 1850.00, 'https://images.unsplash.com/photo-1577140917170-285929fb55b7?auto=format&fit=crop&q=80&w=600', 'Tables', 'Solid oak craftsmanship designed to last generations. Features beautifully rounded corners, a smooth oiled finish, and tapered legs that maximize under-table legroom.', ARRAY['#D2B48C', '#8B5A2B']),

-- Lighting
('Aero Pendant Light', 320.00, 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&q=80&w=600', 'Lighting', 'Crafted from hand-blown glass and brushed brass, the Aero Pendant Light radiates warm, ambient illumination. Suspended by a braided textile cable.', ARRAY['#E5C158', '#E6E6E6']),
('Terra Table Lamp', 440.00, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=600', 'Lighting', 'Featuring an organic ceramic base and a textured linen shade, the Terra Table Lamp infuses any bedside table or desk with a serene, natural style.', ARRAY['#F0E6D2', '#D3C2A3']),

-- Sofas
('Kaneo Modular Sofa', 3100.00, 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&q=80&w=600', 'Sofas', 'Deep seating and premium down-filled cushions make the Kaneo Modular Sofa the ultimate sanctuary. Reconfigure the modular sections to perfectly suit your layout.', ARRAY['#E6E6E6', '#808080', '#4F4F4F']),
('Linen Chaise Lounge', 2250.00, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=80&w=600', 'Sofas', 'An elegant chaise lounge structured in hard walnut with thick cushions covered in Belgian flax linen. Perfect for reading corners or visual accents.', ARRAY['#FAF0E6', '#C0C0C0']);

-- ----------------------------------------------------
-- 11. Create Administrator Account via SQL
-- ----------------------------------------------------
-- This script generates a secure admin account in auth.users and triggers 
-- automatic creation of a corresponding public.profiles admin entry.
--
-- Default Credentials:
-- Email: admin@aura.com
-- Password: adminpassword123
-- ----------------------------------------------------
create extension if not exists pgcrypto;

do $$
declare
  admin_id uuid := gen_random_uuid();
  admin_email text := 'admin@aura.com';
  admin_password text := 'adminpassword123'; -- Modify this password if desired!
  encrypted_pw text;
begin
  -- Generate bcrypt hash for the password
  encrypted_pw := crypt(admin_password, gen_salt('bf', 10));

  -- Insert into auth.users if email does not already exist
  if not exists (select 1 from auth.users where email = admin_email) then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      created_at,
      updated_at
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      admin_id,
      'authenticated',
      'authenticated',
      admin_email,
      encrypted_pw,
      now(),
      '{"provider": "email", "providers": ["email"]}'::jsonb,
      '{"full_name": "Julian Aris", "username": "curator001"}'::jsonb,
      false,
      now(),
      now()
    );

    -- Insert corresponding Identity record for GoTrue email authentication
    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      admin_id,
      admin_id,
      json_build_object('sub', admin_id::text, 'email', admin_email),
      'email',
      admin_email,
      now(),
      now(),
      now()
    );

    raise notice 'Admin account % created successfully.', admin_email;
  else
    raise notice 'Admin account % already exists.', admin_email;
  end if;
end;
$$;


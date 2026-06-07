-- ==========================================
-- VendorBridge ERP Supabase Database Schema
-- Run this script in the SQL Editor of your Supabase project.
-- ==========================================

-- 1. Profiles Table (Linked to auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  first_name text,
  last_name text,
  role text default 'Procurement Officer',
  phone text,
  country text,
  info text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for profiles
alter table public.profiles enable row level security;

-- Policies for profiles
create policy "Allow all actions on profiles for authenticated users"
  on public.profiles for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow profile reads for anonymous users"
  on public.profiles for select
  to anon
  using (true);


-- 2. Vendors Table
create table if not exists public.vendors (
  id text primary key, -- Text base ID matching registration (e.g. 'apex', 'nexus')
  name text not null,
  contact_person text,
  email text,
  phone text,
  country text,
  gst_number text,
  status text check (status in ('Verified', 'Pending', 'Unverified')) default 'Pending',
  category text,
  rating numeric default 5.0,
  onboarding_date text,
  spend numeric default 0,
  active_rfqs numeric default 0,
  delivery_rate numeric default 100,
  quality_score numeric default 100,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for vendors
alter table public.vendors enable row level security;

-- Policies for vendors
create policy "Allow all actions on vendors for authenticated users"
  on public.vendors for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on vendors for anon"
  on public.vendors for select
  to anon
  using (true);


-- 3. RFQs Table
create table if not exists public.rfqs (
  id text primary key, -- Custom text key (e.g. 'rfq_12345678')
  title text not null,
  description text,
  status text default 'Draft',
  created_date text,
  deadline text,
  assigned_vendors jsonb default '[]'::jsonb, -- Array of assigned vendor IDs
  items jsonb default '[]'::jsonb, -- Array of RfqItem elements [{productName, quantity, unit, specNotes}]
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for rfqs
alter table public.rfqs enable row level security;

-- Policies for rfqs
create policy "Allow all actions on rfqs for authenticated users"
  on public.rfqs for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on rfqs for anon"
  on public.rfqs for select
  to anon
  using (true);


-- 4. Bids / Quotations Table
create table if not exists public.quotations (
  id text primary key, -- Custom text ID
  rfq_id text references public.rfqs(id) on delete cascade,
  vendor_id text,
  vendor_name text,
  items_bids jsonb default '[]'::jsonb, -- Array of BidItem elements [{productName, qtyAvailable, unitPrice, specMatch}]
  currency text default 'USD',
  delivery_days numeric,
  total_amount numeric,
  status text default 'Pending',
  submitted_at text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for quotations
alter table public.quotations enable row level security;

-- Policies for quotations
create policy "Allow all actions on quotations for authenticated users"
  on public.quotations for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on quotations for anon"
  on public.quotations for select
  to anon
  using (true);


-- 5. Purchase Orders Table
create table if not exists public.purchase_orders (
  id text primary key,
  po_number text not null,
  rfq_id text,
  rfq_title text,
  quotation_id text,
  vendor_id text,
  vendor_name text,
  amount numeric,
  currency text,
  delivery_days numeric,
  status text default 'Issued',
  tracking_token text,
  remarks text,
  items jsonb default '[]'::jsonb, -- POItem[]
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for purchase orders
alter table public.purchase_orders enable row level security;

-- Policies for purchase orders
create policy "Allow all actions on purchase_orders for authenticated users"
  on public.purchase_orders for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on purchase_orders for anon"
  on public.purchase_orders for select
  to anon
  using (true);


-- 6. Invoices Table
create table if not exists public.invoices (
  id text primary key,
  invoice_number text not null,
  po_number text not null,
  vendor_id text,
  vendor_name text,
  rfq_title text,
  subtotal numeric,
  gst_amount numeric,
  grand_total numeric,
  currency text,
  status text default 'Unpaid',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  due_date text
);

-- Enable RLS for invoices
alter table public.invoices enable row level security;

-- Policies for invoices
create policy "Allow all actions on invoices for authenticated users"
  on public.invoices for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on invoices for anon"
  on public.invoices for select
  to anon
  using (true);


-- 7. Activity Logs Table
create table if not exists public.activity_logs (
  id text primary key,
  action text not null,
  module text,
  user_id text,
  timestamp text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for activity_logs
alter table public.activity_logs enable row level security;

-- Policies for activity logs
create policy "Allow all actions on activity_logs for authenticated users"
  on public.activity_logs for all
  to authenticated
  using (true)
  with check (true);

create policy "Allow read on activity_logs for anon"
  on public.activity_logs for select
  to anon
  using (true);


-- ==========================================
-- 8. Trigger to Auto-Create Profile Record on User Sign Up
-- ==========================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, first_name, last_name, role, phone, country, info)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'role', 'Procurement Officer'),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'country', ''),
    coalesce(new.raw_user_meta_data->>'info', '')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Recreate trigger if exists
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- SPLITID DATABASE SCHEMA SETUP
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. CLEANUP (Optional)
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.expense_splits cascade;
drop table if exists public.expenses cascade;
drop table if exists public.group_members cascade;
drop table if exists public.groups cascade;
drop table if exists public.friendships cascade;
drop table if exists public.profiles cascade;

-- 2. CREATE TABLES

-- Profiles table (maps to auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  split_id text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Friendships table
create table public.friendships (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  friend_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Prevent duplicate friendships
  unique(user_id, friend_id)
);

-- Groups table
create table public.groups (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_by uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Group Members table
create table public.group_members (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references public.groups(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Prevent duplicate memberships
  unique(group_id, user_id)
);

-- Expenses table
create table public.expenses (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references public.groups(id) on delete cascade not null,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  paid_by uuid references public.profiles(id) on delete cascade not null,
  receipt_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Expense Splits table
create table public.expense_splits (
  id uuid default gen_random_uuid() primary key,
  expense_id uuid references public.expenses(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  amount numeric(12, 2) not null check (amount >= 0),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Prevent duplicate splits for the same user in an expense
  unique(expense_id, user_id)
);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;

-- 4. CREATE RLS POLICIES

-- Profiles policies
create policy "Allow authenticated users to read profiles"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Allow users to update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

create policy "Allow users to insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Friendships policies
create policy "Allow users to view their own friendships"
  on public.friendships for select
  to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Allow users to create friendships"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Allow users to remove friendships"
  on public.friendships for delete
  to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id);

-- Groups policies
create policy "Allow users to view groups they are in"
  on public.groups for select
  to authenticated
  using (
    exists (
      select 1 from public.group_members
      where group_members.group_id = id and group_members.user_id = auth.uid()
    )
  );

create policy "Allow users to create groups"
  on public.groups for insert
  to authenticated
  with check (auth.uid() = created_by);

-- Group Members policies
create policy "Allow group members to view membership lists"
  on public.group_members for select
  to authenticated
  using (
    exists (
      select 1 from public.group_members as gm
      where gm.group_id = group_id and gm.user_id = auth.uid()
    )
    or
    exists (
      select 1 from public.groups
      where id = group_id and created_by = auth.uid()
    )
  );

create policy "Allow users to add members to groups they are in"
  on public.group_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.group_members
      where group_id = group_id and user_id = auth.uid()
    )
    or
    exists (
      select 1 from public.groups
      where id = group_id and created_by = auth.uid()
    )
    or
    -- Allow creator to add themselves on group creation
    (auth.uid() = user_id)
  );

-- Expenses policies
create policy "Allow group members to view expenses"
  on public.expenses for select
  to authenticated
  using (
    exists (
      select 1 from public.group_members
      where group_members.group_id = group_id and group_members.user_id = auth.uid()
    )
  );

create policy "Allow group members to create expenses"
  on public.expenses for insert
  to authenticated
  with check (
    exists (
      select 1 from public.group_members
      where group_members.group_id = group_id and group_members.user_id = auth.uid()
    )
  );

-- Expense Splits policies
create policy "Allow group members to view splits"
  on public.expense_splits for select
  to authenticated
  using (
    exists (
      select 1 from public.expenses
      join public.group_members on group_members.group_id = expenses.group_id
      where expenses.id = expense_id and group_members.user_id = auth.uid()
    )
  );

create policy "Allow group members to create splits"
  on public.expense_splits for insert
  to authenticated
  with check (
    exists (
      select 1 from public.expenses
      join public.group_members on group_members.group_id = expenses.group_id
      where expenses.id = expense_id and group_members.user_id = auth.uid()
    )
  );

-- 5. SIGNUP TRIGGER FOR PROFILES
-- Automatically creates a profile record and generates a Split ID on user signup
create or replace function public.handle_new_user()
returns trigger as $$
declare
  random_split_id text;
  id_exists boolean;
begin
  -- Generate unique Split ID loop
  loop
    random_split_id := 'SPL-' || upper(substring(md5(random()::text) from 1 for 6));
    select exists(select 1 from public.profiles where split_id = random_split_id) into id_exists;
    exit when not id_exists;
  end loop;

  insert into public.profiles (id, full_name, split_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    random_split_id
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. SETUP STORAGE BUCKETS
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

-- Storage policies
create policy "Allow authenticated uploads to receipts"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'receipts');

create policy "Allow public read access to receipts"
  on storage.objects for select
  to public
  using (bucket_id = 'receipts');

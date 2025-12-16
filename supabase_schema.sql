-- Run this SQL in your Supabase SQL Editor to create the profiles table

create table public.profiles (
  uid text not null primary key,
  email text,
  name text,
  phone text,
  address text,
  dob text,
  gender text,
  nickname text,
  profession text,
  experience text,
  goal text,
  profile_photo text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS)
alter table public.profiles enable row level security;

-- Create a policy that allows anyone to read profiles (or restrict as needed)
create policy "Public profiles are viewable by everyone"
  on profiles for select
  using ( true );

-- Create a policy that allows users to insert their own profile
create policy "Users can insert their own profile"
  on profiles for insert
  with check ( true );

-- Create a policy that allows users to update their own profile
create policy "Users can update own profile"
  on profiles for update
  using ( auth.uid()::text = uid );

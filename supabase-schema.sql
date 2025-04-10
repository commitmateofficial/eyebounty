
-- Create extension for UUID generation
create extension if not exists "uuid-ossp";

-- Enable RLS (Row Level Security)
alter table auth.users enable row level security;

-- Create opportunities table
create table public.opportunities (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  brand text not null,
  brand_id uuid not null references auth.users(id),
  description text not null,
  requirements text not null,
  payment_rate numeric not null check (payment_rate >= 1),
  total_budget numeric not null check (total_budget >= 100),
  cap_per_creator numeric not null check (cap_per_creator >= 10),
  tags text[] not null default '{}',
  sample_video_url text,
  status text not null check (status in ('active', 'closed', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create applications table
create table public.applications (
  id uuid primary key default uuid_generate_v4(),
  opportunity_id uuid not null references public.opportunities(id),
  creator_id uuid not null references auth.users(id),
  creator_name text not null,
  content_url text not null,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'other')),
  status text not null check (status in ('pending', 'approved', 'rejected')),
  view_count numeric not null default 0,
  earned_amount numeric not null default 0,
  notes text,
  applied_at timestamptz not null default now(),
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Create RLS policies for opportunities

-- Brands can create their own opportunities
create policy "Brands can create their own opportunities"
on public.opportunities for insert
to authenticated
with check (brand_id = auth.uid());

-- Anyone can read active opportunities
create policy "Anyone can read active opportunities"
on public.opportunities for select
to authenticated
using (status = 'active' or brand_id = auth.uid());

-- Brands can update their own opportunities
create policy "Brands can update their own opportunities"
on public.opportunities for update
to authenticated
using (brand_id = auth.uid())
with check (brand_id = auth.uid());

-- Brands can delete their own opportunities
create policy "Brands can delete their own opportunities"
on public.opportunities for delete
to authenticated
using (brand_id = auth.uid());

-- Create RLS policies for applications

-- Creators can submit applications
create policy "Creators can submit applications"
on public.applications for insert
to authenticated
with check (creator_id = auth.uid());

-- Brands can read applications for their opportunities
create policy "Brands can read applications for their opportunities"
on public.applications for select
to authenticated
using (
  creator_id = auth.uid() or 
  opportunity_id in (
    select id from public.opportunities where brand_id = auth.uid()
  )
);

-- Brands can update applications for their opportunities
create policy "Brands can update applications for their opportunities"
on public.applications for update
to authenticated
using (
  opportunity_id in (
    select id from public.opportunities where brand_id = auth.uid()
  )
);

-- Creators can read their own applications
create policy "Creators can read their own applications"
on public.applications for select
to authenticated
using (creator_id = auth.uid());

-- Create function to update the updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers for updated_at
create trigger update_opportunities_updated_at
before update on public.opportunities
for each row
execute function public.handle_updated_at();

create trigger update_applications_updated_at
before update on public.applications
for each row
execute function public.handle_updated_at();

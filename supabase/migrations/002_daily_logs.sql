-- Add default multiplier settings to profiles
alter table public.profiles
  add column default_carbs_multiplier numeric(4,2) not null default 1.5,
  add column default_protein_multiplier numeric(4,2) not null default 1.5;

-- Create daily_logs table
create table public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,

  exercise_today boolean not null default false,

  carbs_multiplier numeric(4,2) not null default 1.5,
  protein_multiplier numeric(4,2) not null default 1.5,

  target_carbs_g numeric(7,2),
  target_protein_g numeric(7,2),
  target_fat_g numeric(5,2) not null default 50,
  target_calories integer,

  total_carbs_g numeric(7,2) not null default 0,
  total_protein_g numeric(7,2) not null default 0,
  total_fat_g numeric(7,2) not null default 0,
  total_calories integer not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint daily_logs_user_date_unique unique (user_id, date),
  constraint daily_logs_multipliers_check check (
    carbs_multiplier >= 0.5 and carbs_multiplier <= 5
    and protein_multiplier >= 0.5 and protein_multiplier <= 5
  ),
  constraint daily_logs_targets_check check (
    (target_carbs_g is null or target_carbs_g >= 0)
    and (target_protein_g is null or target_protein_g >= 0)
    and (target_fat_g >= 0)
    and (target_calories is null or target_calories >= 0)
  ),
  constraint daily_logs_totals_check check (
    total_carbs_g >= 0
    and total_protein_g >= 0
    and total_fat_g >= 0
    and total_calories >= 0
  )
);

create index daily_logs_user_id_date_idx on public.daily_logs(user_id, date desc);

create trigger daily_logs_set_updated_at
  before update on public.daily_logs
  for each row execute function public.set_updated_at();

alter table public.daily_logs enable row level security;

create policy "Users can view their own daily logs"
  on public.daily_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert their own daily logs"
  on public.daily_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own daily logs"
  on public.daily_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own daily logs"
  on public.daily_logs for delete
  using (auth.uid() = user_id);

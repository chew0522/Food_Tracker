create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,

  weight_value numeric(5,2),
  weight_unit text not null default 'kg',

  daily_calorie_target integer,
  daily_carbs_target_g numeric(6,2),
  daily_protein_target_g numeric(6,2),
  daily_fat_target_g numeric(6,2),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_weight_unit_check check (weight_unit in ('kg', 'lb')),
  constraint profiles_weight_value_check check (
    weight_value is null or weight_value > 0
  ),
  constraint profiles_daily_calorie_target_check check (
    daily_calorie_target is null or daily_calorie_target >= 0
  ),
  constraint profiles_daily_carbs_target_check check (
    daily_carbs_target_g is null or daily_carbs_target_g >= 0
  ),
  constraint profiles_daily_protein_target_check check (
    daily_protein_target_g is null or daily_protein_target_g >= 0
  ),
  constraint profiles_daily_fat_target_check check (
    daily_fat_target_g is null or daily_fat_target_g >= 0
  )
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  title text not null,
  meal_type text not null,
  description text,
  portion_text text,
  eaten_at timestamptz not null,

  ai_carbs_g numeric(7,2),
  ai_protein_g numeric(7,2),
  ai_fat_g numeric(7,2),
  ai_calories integer,
  ai_confidence numeric(4,3),
  ai_notes text,

  manual_carbs_g numeric(7,2),
  manual_protein_g numeric(7,2),
  manual_fat_g numeric(7,2),
  manual_calories integer,
  use_manual_values boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint meals_meal_type_check check (
    meal_type in (
      'Breakfast',
      'Brunch',
      'Lunch',
      'Tea Time',
      'Dinner',
      'Supper',
      'Snack',
      'Drink',
      'Dessert',
      'Other'
    )
  ),
  constraint meals_ai_macros_check check (
    (ai_carbs_g is null or ai_carbs_g >= 0)
    and (ai_protein_g is null or ai_protein_g >= 0)
    and (ai_fat_g is null or ai_fat_g >= 0)
    and (ai_calories is null or ai_calories >= 0)
  ),
  constraint meals_ai_confidence_check check (
    ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)
  ),
  constraint meals_manual_macros_check check (
    (manual_carbs_g is null or manual_carbs_g >= 0)
    and (manual_protein_g is null or manual_protein_g >= 0)
    and (manual_fat_g is null or manual_fat_g >= 0)
    and (manual_calories is null or manual_calories >= 0)
  ),
  constraint meals_id_user_id_unique unique (id, user_id)
);

create table public.meal_photos (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,

  storage_path text not null,
  image_type text not null,
  original_filename text,
  compressed_size_bytes integer,
  width integer,
  height integer,

  created_at timestamptz not null default now(),

  constraint meal_photos_meal_user_fk foreign key (meal_id, user_id)
    references public.meals(id, user_id) on delete cascade,
  constraint meal_photos_image_type_check check (
    image_type in ('food', 'nutrition_label', 'other')
  ),
  constraint meal_photos_compressed_size_check check (
    compressed_size_bytes is null or compressed_size_bytes >= 0
  ),
  constraint meal_photos_dimensions_check check (
    (width is null or width > 0)
    and (height is null or height > 0)
  )
);

create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  weight_value numeric(5,2) not null,
  weight_unit text not null default 'kg',
  logged_at timestamptz not null default now(),

  created_at timestamptz not null default now(),

  constraint weight_logs_weight_unit_check check (weight_unit in ('kg', 'lb')),
  constraint weight_logs_weight_value_check check (weight_value > 0)
);

create index profiles_email_idx on public.profiles(email);
create index meals_user_id_eaten_at_idx on public.meals(user_id, eaten_at desc);
create index meals_user_id_meal_type_idx on public.meals(user_id, meal_type);
create index meal_photos_meal_id_idx on public.meal_photos(meal_id);
create index meal_photos_user_id_idx on public.meal_photos(user_id);
create index weight_logs_user_id_logged_at_idx on public.weight_logs(user_id, logged_at desc);

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger meals_set_updated_at
before update on public.meals
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.meal_photos enable row level security;
alter table public.weight_logs enable row level security;

create policy "Users can view their own profile"
on public.profiles for select
using (auth.uid() = id);

create policy "Users can update their own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Users can insert their own profile"
on public.profiles for insert
with check (auth.uid() = id);

create policy "Users can view their own meals"
on public.meals for select
using (auth.uid() = user_id);

create policy "Users can insert their own meals"
on public.meals for insert
with check (auth.uid() = user_id);

create policy "Users can update their own meals"
on public.meals for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own meals"
on public.meals for delete
using (auth.uid() = user_id);

create policy "Users can view their own meal photos"
on public.meal_photos for select
using (auth.uid() = user_id);

create policy "Users can insert their own meal photos"
on public.meal_photos for insert
with check (auth.uid() = user_id);

create policy "Users can update their own meal photos"
on public.meal_photos for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own meal photos"
on public.meal_photos for delete
using (auth.uid() = user_id);

create policy "Users can view their own weight logs"
on public.weight_logs for select
using (auth.uid() = user_id);

create policy "Users can insert their own weight logs"
on public.weight_logs for insert
with check (auth.uid() = user_id);

create policy "Users can update their own weight logs"
on public.weight_logs for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own weight logs"
on public.weight_logs for delete
using (auth.uid() = user_id);

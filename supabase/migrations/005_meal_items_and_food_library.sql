-- A meal now contains many foods (meal_items). The meals row keeps the
-- summed totals (manual_* columns, use_manual_values = true) so dashboard
-- and daily-log queries keep working unchanged.

create table public.food_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,

  name text not null,
  serving_label text not null default '1 serving',
  carbs_g numeric(7,2) not null default 0,
  protein_g numeric(7,2) not null default 0,
  fat_g numeric(7,2) not null default 0,

  last_used_at timestamptz,
  created_at timestamptz not null default now(),

  constraint food_library_macros_check check (
    carbs_g >= 0 and protein_g >= 0 and fat_g >= 0
  ),
  constraint food_library_user_name_unique unique (user_id, name)
);

create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  food_id uuid references public.food_library(id) on delete set null,

  name text not null,
  serving_label text not null default '1 serving',
  quantity numeric(7,2) not null default 1,
  -- macros are per ONE serving; item total = per-serving value * quantity
  carbs_g numeric(7,2) not null default 0,
  protein_g numeric(7,2) not null default 0,
  fat_g numeric(7,2) not null default 0,
  sort_order integer not null default 0,

  created_at timestamptz not null default now(),

  constraint meal_items_quantity_check check (quantity > 0),
  constraint meal_items_macros_check check (
    carbs_g >= 0 and protein_g >= 0 and fat_g >= 0
  )
);

create index food_library_user_id_idx on public.food_library(user_id, last_used_at desc);
create index meal_items_meal_id_idx on public.meal_items(meal_id, sort_order);
create index meal_items_user_id_idx on public.meal_items(user_id);

alter table public.food_library enable row level security;
alter table public.meal_items enable row level security;

create policy "Users can view their own foods"
on public.food_library for select using (auth.uid() = user_id);
create policy "Users can insert their own foods"
on public.food_library for insert with check (auth.uid() = user_id);
create policy "Users can update their own foods"
on public.food_library for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own foods"
on public.food_library for delete using (auth.uid() = user_id);

create policy "Users can view their own meal items"
on public.meal_items for select using (auth.uid() = user_id);
create policy "Users can insert their own meal items"
on public.meal_items for insert with check (auth.uid() = user_id);
create policy "Users can update their own meal items"
on public.meal_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own meal items"
on public.meal_items for delete using (auth.uid() = user_id);

-- Backfill: every existing meal becomes a meal with a single food item.
insert into public.meal_items
  (meal_id, user_id, name, serving_label, quantity, carbs_g, protein_g, fat_g, sort_order)
select
  m.id,
  m.user_id,
  m.title,
  '1 serving',
  1,
  coalesce(case when m.use_manual_values then m.manual_carbs_g else m.ai_carbs_g end, 0),
  coalesce(case when m.use_manual_values then m.manual_protein_g else m.ai_protein_g end, 0),
  coalesce(case when m.use_manual_values then m.manual_fat_g else m.ai_fat_g end, 0),
  0
from public.meals m
where not exists (select 1 from public.meal_items i where i.meal_id = m.id);

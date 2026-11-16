-- Adds a starter set of foods to "My foods" for ONE user only.
-- Run once in the Supabase SQL editor (after migration 005). Safe to re-run:
-- a food with the same name is updated instead of duplicated.
--
-- Before running: replace the user id below with yours.
-- Find it in Supabase: Authentication -> Users -> "User UID", or run:
--   select id, email from auth.users;

do $$
declare
  uid uuid := 'a81753c2-c1e8-4119-bf2e-8746c81072a7'; -- <-- paste YOUR user id here
begin
  if not exists (select 1 from public.profiles where id = uid) then
    raise exception 'No profile found for user id %. Paste your own user id above.', uid;
  end if;

  insert into public.food_library (user_id, name, serving_label, carbs_g, protein_g, fat_g)
  values
    (uid, 'Protein powder',                                         '1 scoop (~30 g)',     3,    24,   1.5),
    (uid, 'Greek yogurt, plain low-fat',                            '200 g',               8,    20,   4),
    (uid, 'Unsweetened soy milk (HomeSoy, from label)',             '250 ml',              3,    6.3,  4),
    (uid, 'Broccoli, steamed',                                      '200 g',               13,   5.6,  0.8),
    (uid, 'Bell pepper (lantern chilli)',                           '1 medium (~120 g)',   7,    1.2,  0.4),
    (uid, 'Corn, steamed',                                          '1 medium cob',        21,   3.4,  1.5),
    (uid, 'Wholemeal bread',                                        '1 slice (~35 g)',     14,   4,    1),
    (uid, 'Weet-Bix Protein Bites Caramel Crunch',                  '50 g (1 serve)',      33,   10.2, 1),
    (uid, 'Almonds',                                                '10 g (~8 nuts)',      2.2,  2.1,  5),
    (uid, 'Pistachios, shelled',                                    '28 g (~49 kernels)',  8,    6,    13),
    (uid, 'Stir-fried broccoli, economy rice stall (estimate)',     '1 scoop (~150 g)',    10,   4,    12)
  on conflict (user_id, name) do update
    set serving_label = excluded.serving_label,
        carbs_g = excluded.carbs_g,
        protein_g = excluded.protein_g,
        fat_g = excluded.fat_g;
end
$$;

-- Create storage bucket for food photos
insert into storage.buckets (id, name, public)
values ('food-photos', 'food-photos', true)
on conflict (id) do nothing;

-- Allow users to manage their own food photos
create policy "Users can view their own food photos"
on storage.objects for select
using (bucket_id = 'food-photos' and auth.uid() = owner);

create policy "Users can upload their own food photos"
on storage.objects for insert
with check (bucket_id = 'food-photos' and auth.uid() = owner);

create policy "Users can update their own food photos"
on storage.objects for update
using (bucket_id = 'food-photos' and auth.uid() = owner)
with check (bucket_id = 'food-photos' and auth.uid() = owner);

create policy "Users can delete their own food photos"
on storage.objects for delete
using (bucket_id = 'food-photos' and auth.uid() = owner);

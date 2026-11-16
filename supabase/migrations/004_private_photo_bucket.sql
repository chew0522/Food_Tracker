-- Make the food photo bucket private. The app serves photos through
-- short-lived signed URLs generated server-side, so public URLs are no
-- longer needed (and previously let anyone with a link view a photo).
update storage.buckets set public = false where id = 'food-photos';

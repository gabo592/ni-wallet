begin;

-- The permissive operation policies above grant access. This restrictive guard
-- preserves isolation even if another bucket's policy accidentally grants more.
create policy avatars_owner_guard on storage.objects as restrictive
for all to anon, authenticated
using (bucket_id <> 'avatars' or (
  (select auth.uid()) is not null and
  (storage.foldername(name))[1] = (select auth.uid())::text
))
with check (bucket_id <> 'avatars' or (
  (select auth.uid()) is not null and
  (storage.foldername(name))[1] = (select auth.uid())::text and
  name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.webp$')
));

commit;

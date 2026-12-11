begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();
select has_column('public', 'profiles', 'avatar_path', 'Profiles stores an optional avatar reference');
select ok(not (select public from storage.buckets where id = 'avatars'), 'Avatars bucket is private');
select is((select file_size_limit from storage.buckets where id = 'avatars'), 2097152::bigint, 'Avatar bucket enforces the size limit');
select ok(not ('image/svg+xml' = any((select allowed_mime_types from storage.buckets where id = 'avatars')::text[])), 'SVG uploads are not allowed');
insert into auth.users(id, email) values
('20000000-0000-0000-0000-000000000001','avatar-alice@example.test'),
('20000000-0000-0000-0000-000000000002','avatar-bob@example.test');
select is((select avatar_path from public.profiles where id = '20000000-0000-0000-0000-000000000001'), null::text, 'New profiles have no avatar');
insert into storage.objects(bucket_id,name,owner_id) values
('avatars','20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001.webp','20000000-0000-0000-0000-000000000001'),
('avatars','20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000002.webp','20000000-0000-0000-0000-000000000002');
-- Prove the restrictive guard defeats an accidentally broad permissive policy.
create policy avatar_test_broad on storage.objects for all to anon,authenticated using (bucket_id = 'avatars') with check (bucket_id = 'avatars');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"20000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
select is((select count(*) from storage.objects where bucket_id = 'avatars'),1::bigint,'Users can list only their own folder');
select is((select count(*) from storage.objects where name like '20000000-0000-0000-0000-000000000002/%'),0::bigint,'Other users images cannot be read');
select lives_ok($$insert into storage.objects(bucket_id,name,owner_id) values ('avatars','20000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000003.webp','20000000-0000-0000-0000-000000000001')$$,'Users can upload to their own folder');
select throws_ok($$insert into storage.objects(bucket_id,name) values ('avatars','20000000-0000-0000-0000-000000000002/30000000-0000-0000-0000-000000000003.webp')$$,'42501',null,'Cross-user uploads are blocked');
select throws_ok($$insert into storage.objects(bucket_id,name) values ('avatars','30000000-0000-0000-0000-000000000003.webp')$$,'42501',null,'Root uploads are blocked');
select throws_ok($$insert into storage.objects(bucket_id,name) values ('avatars','20000000-0000-0000-0000-000000000001/nested/30000000-0000-0000-0000-000000000003.webp')$$,'42501',null,'Unexpected nested paths are blocked');
select lives_ok($$update storage.objects set metadata = '{"checked":true}' where name = '20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001.webp'$$,'Users can update their own object');
with changed as (update storage.objects set metadata = '{"forbidden":true}' where name like '20000000-0000-0000-0000-000000000002/%' returning id) select is((select count(*) from changed),0::bigint,'Users cannot update another users objects');
select throws_ok($$update storage.objects set name = '20000000-0000-0000-0000-000000000002/40000000-0000-0000-0000-000000000004.webp' where name = '20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001.webp'$$,'42501',null,'Moving an object to another user is blocked');
select lives_ok($$update public.profiles set avatar_path = '20000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-000000000001.webp'$$,'Users can reference their own avatar');
select throws_ok($$update public.profiles set avatar_path = '20000000-0000-0000-0000-000000000002/10000000-0000-0000-0000-000000000002.webp'$$,'23514',null,'Profiles cannot reference another user avatar');
select throws_ok($$update public.profiles set avatar_path = 'https://example.test/signed/photo?token=secret'$$,'23514',null,'Profiles cannot persist external or signed URLs');
select throws_ok($$update public.profiles set avatar_path = '20000000-0000-0000-0000-000000000001/../photo.webp'$$,'23514',null,'Profiles reject path traversal');
select lives_ok($$update public.profiles set avatar_path = null$$,'Users can clear the avatar reference');
select set_config('storage.allow_delete_query','true',true);
with deleted as (delete from storage.objects where name like '20000000-0000-0000-0000-000000000002/%' returning id) select is((select count(*) from deleted),0::bigint,'Users cannot delete another user objects');
select lives_ok($$delete from storage.objects where name = '20000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000003.webp'$$,'Users can delete their own object');
select set_config('request.jwt.claims','{}',true);
select is((select count(*) from storage.objects where bucket_id = 'avatars'),0::bigint,'An absent identity cannot read avatars');
reset role;
set local role anon;
select is((select count(*) from storage.objects where bucket_id = 'avatars'),0::bigint,'Anonymous clients cannot read avatars even with broad policies');
select throws_ok($$insert into storage.objects(bucket_id,name) values ('avatars','20000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000003.webp')$$,'42501',null,'Anonymous clients cannot upload avatars');
reset role;
select * from finish();
rollback;


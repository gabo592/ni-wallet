begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();
insert into auth.users(id,email) values
('40000000-0000-4000-8000-000000000001','categories1@example.test'),
('40000000-0000-4000-8000-000000000002','categories2@example.test');
set local role anon;
select throws_ok('select * from public.categories','42501',null,'Anonymous reads denied');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000001"}',true);
select is((select count(*) from categories where kind='expense'),5::bigint,'Own expense defaults');
select is((select count(*) from categories where kind='income'),3::bigint,'Own income defaults');
select throws_ok('select public.seed_categories(auth.uid())','42501',null,'Clients cannot seed');
insert into categories(name,kind,icon,color) values ('Test','expense','food','green'),('Test','income','tag','blue');
update categories set archived=true where name='Test';
select throws_ok($$insert into categories(name,kind,icon,color) values ('TEST','expense','food','green')$$,'23505',null,'Archived names reserved per type');
select throws_ok($$update categories set name=' '$$,'23514',null,'Reject blank names');
select throws_ok($$update categories set kind='income'$$,'42501',null,'Type is immutable');
select throws_ok('update categories set user_id=gen_random_uuid()','42501',null,'Ownership is immutable');
select throws_ok('delete from categories','42501',null,'No client deletion');
select throws_ok($$insert into categories(user_id,name,kind,icon,color) values ('40000000-0000-4000-8000-000000000002','Other','income','tag','blue')$$,'42501',null,'Cannot insert for another user');
update categories set name='Edited',archived=false where archived;
select is((select count(*) from categories where name='Edited' and not archived),2::bigint,'Edit and restore');
select set_config('request.jwt.claims','{"sub":"40000000-0000-4000-8000-000000000002"}',true);
select is((select count(*) from categories where name='Edited'),0::bigint,'No cross-user reads');
with changed as (update categories set archived=true returning id)
select is(count(*),8::bigint,'Only own categories updated') from changed;
select * from finish();
rollback;

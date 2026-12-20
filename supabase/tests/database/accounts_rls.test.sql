begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();
insert into auth.users(id,email) values
('30000000-0000-4000-8000-000000000001','first@example.test'),
('30000000-0000-4000-8000-000000000002','second@example.test');
set local role anon;
select throws_ok('select * from public.accounts','42501',null,'Anonymous reads denied');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000001"}',true);
insert into accounts(id,name,kind,icon,color,currency,opening_cents)
values ('30000000-0000-4000-8000-000000000003','Cash','cash','wallet','green','NIO',10);
select is((select opening_cents from accounts),10::bigint,'Opening cents persist');
select throws_ok($$insert into accounts(id,name,kind,icon,color,currency,opening_cents) select id,name,kind,icon,color,currency,opening_cents from accounts$$,'23505',null,'Retries cannot duplicate accounts');
select throws_ok($$insert into accounts(id,name,kind,icon,color,currency,opening_cents) select gen_random_uuid(),name,kind,icon,color,currency,-1 from accounts$$,'23514',null,'Reject negative balances');
select throws_ok('update accounts set opening_cents=1','42501',null,'Opening balance is immutable');
select throws_ok($$update accounts set currency='USD'$$,'42501',null,'Currency is immutable');
select throws_ok('update accounts set user_id=gen_random_uuid()','42501',null,'Ownership is immutable');
select throws_ok('delete from accounts','42501',null,'No client deletion');
update accounts set name='Savings',archived=true;
select is((select name from accounts where archived),'Savings','Owner can edit and archive');
select set_config('request.jwt.claims','{"sub":"30000000-0000-4000-8000-000000000002"}',true);
select is((select count(*) from accounts),0::bigint,'Other users cannot read accounts');
with changed as (update accounts set archived=false returning id)
select is((select count(*) from changed),0::bigint,'Other users cannot restore accounts');
select * from finish();
rollback;

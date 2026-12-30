begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();

insert into auth.users(id,email) values
  ('70000000-0000-4000-8000-000000000001','budget-owner@example.test'),
  ('70000000-0000-4000-8000-000000000002','budget-other@example.test');

set local role anon;
select throws_ok('select budget_month()', '42501', null, 'Anonymous budget reads are denied');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"70000000-0000-4000-8000-000000000001"}',true);
insert into accounts(id,name,currency,opening_cents,kind,icon,color)
values (auth.uid(),'Cash','NIO',1000000,'cash','wallet','green');
insert into credit_cards(id,name,brand,currency,limit_cents)
values (auth.uid(),'Card','visa','USD',300000);

create function pg_temp.category(label text) returns uuid language sql stable as $$
  select id from public.categories where name = label
$$;

insert into monthly_budgets(category_id, month, currency, limit_cents) values
  (pg_temp.category('Alimentación'),'2025-01-01','NIO',50000),
  (pg_temp.category('Alimentación'),'2025-01-01','USD',2000),
  (pg_temp.category('Alimentación'),'2025-02-01','NIO',20000);
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(pg_temp.category('Alimentación'),'2025-01-01','NIO',1)$$,'23505',null,'One limit per owner, category, month and currency');
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(pg_temp.category('Alimentación'),'2025-01-05','NIO',1)$$,'23514',null,'Require a calendar month start');
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(pg_temp.category('Alimentación'),'2025-03-01','NIO',0)$$,'23514',null,'Reject a nonpositive limit');
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(pg_temp.category('Salario'),'2025-01-01','NIO',1)$$,'42501',null,'Income cannot have a spending budget');

create function pg_temp.ledger_expense(d date, cents bigint, label text) returns jsonb language sql as $$
  select jsonb_build_object('account',auth.uid(),'category',pg_temp.category(label),'kind','expense',
    'original',cents,'applied',cents,'currency','NIO','date',d,'description','Budget fixture')
$$;
create function pg_temp.spent(m date, denomination text) returns text language sql as $$
  select b->>'spentCents' from jsonb_array_elements(budget_month(m)->'budgets') b
  where b->>'currency' = denomination
$$;
select save_transaction(auth.uid(),0,pg_temp.ledger_expense('2025-01-01',1000,'Alimentación'));
select save_transaction(gen_random_uuid(),0,pg_temp.ledger_expense('2025-01-31',900,'Transporte'));
select save_transaction(gen_random_uuid(),0,pg_temp.ledger_expense('2025-02-01',2000,'Alimentación'));
select save_transaction(gen_random_uuid(),0,pg_temp.ledger_expense('2025-01-31',700,'Salario') || '{"kind":"income"}');

select post_card_operation(jsonb_build_object('id',gen_random_uuid(),'card',auth.uid(),
  'category',pg_temp.category('Alimentación'),'kind','purchase','date','2025-01-31','description','Converted purchase',
  'originalCurrency','USD','postedCurrency','NIO','original',1000,'posted',36500));
select post_card_operation(jsonb_build_object('id',gen_random_uuid(),'card',auth.uid(),
  'category',pg_temp.category('Alimentación'),'kind','purchase','date','2025-01-31','description','USD purchase',
  'originalCurrency','USD','postedCurrency','USD','original',500,'posted',500));
select post_card_operation(jsonb_build_object('id',gen_random_uuid(),'card',auth.uid(),'origin',auth.uid(),
  'kind','payment','date','2025-01-31','description','Card payment',
  'originalCurrency','NIO','postedCurrency','NIO','original',5000,'posted',5000));

select is(pg_temp.spent('2025-01-01','NIO'),'37500','Count posted expense and purchase once, with no payment or other category');
select is(pg_temp.spent('2025-01-01','USD'),'500','USD is separate from the converted purchase');
select is(pg_temp.spent('2025-02-01','NIO'),'2000','The next month starts at its first calendar day');
select save_transaction(auth.uid(),1,'{"delete":true}');
select is(pg_temp.spent('2025-01-01','NIO'),'36500','Deleted expense drops out of the totals');
select ok(set_card_deleted(auth.uid(),true),'Owner can remove the card');
select is(pg_temp.spent('2025-01-01','NIO'),'36500','Removed cards retain past purchases');

select set_config('request.budget.category',pg_temp.category('Transporte')::text,true);
update categories set archived = true where id = pg_temp.category('Alimentación');
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(pg_temp.category('Alimentación'),'2025-03-01','NIO',1)$$,'42501',null,'An archived category cannot start a new budget');
update monthly_budgets set limit_cents=60000 where month='2025-01-01' and currency='NIO';
select is((select limit_cents from monthly_budgets where month='2025-01-01' and currency='NIO'),60000::bigint,
  'An existing archived category budget may still be adjusted');
select throws_ok($$update monthly_budgets set month='2025-03-01'$$,'42501',null,'Budget identity is immutable');
update profiles set default_currency='USD' where id=auth.uid();
select is(budget_month('2025-01-01')->>'defaultCurrency','USD','Default currency is only a preference');
select is(pg_temp.spent('2025-01-01','NIO'),'36500','Preference change does not revalue spending');

select set_config('request.jwt.claims','{"sub":"70000000-0000-4000-8000-000000000002"}',true);
select is(jsonb_array_length(budget_month('2025-01-01')->'budgets'),0,'Budget overview isolates users');
with changed as (update monthly_budgets set limit_cents=1 returning category_id)
select is(count(*),0::bigint,'A different owner cannot update budgets') from changed;
select throws_ok($$insert into monthly_budgets(category_id,month,currency,limit_cents)
  values(current_setting('request.budget.category')::uuid,'2025-01-01','NIO',1)$$,'42501',null,'A different owner cannot use the category');

with removed as (delete from monthly_budgets returning category_id)
select is(count(*),0::bigint,'A different owner cannot delete budgets') from removed;

select set_config('request.jwt.claims','{"sub":"70000000-0000-4000-8000-000000000001"}',true);
with removed as (delete from monthly_budgets where month='2025-01-01' and currency='NIO' returning category_id)
select is(count(*),1::bigint,'The owner can delete the selected budget') from removed;
select is(jsonb_array_length(budget_month('2025-01-01')->'budgets'),1,'The other budget remains');
select is((select count(*) from card_operations),3::bigint,'Deleting the budget retains card operations');
select is((select count(*) from transactions),3::bigint,'Deleting the budget retains account movements');

select * from finish();
rollback;

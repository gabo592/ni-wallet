begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
insert into auth.users(id,email) values
('50000000-0000-4000-8000-000000000001','tx1@example.test'),
('50000000-0000-4000-8000-000000000002','tx2@example.test');
insert into accounts(id,user_id,name,kind,icon,color,currency,opening_cents)
select id,id,'Cash','cash','wallet','green','NIO',10000 from auth.users where email in ('tx1@example.test','tx2@example.test');
insert into accounts(id,user_id,name,kind,icon,color,currency,opening_cents) values
('50000000-0000-4000-8000-000000000003','50000000-0000-4000-8000-000000000001','Wallet','cash','wallet','green','USD',5000);
create function pg_temp.payload(k text,amount int,d text default '2025-01-15') returns jsonb language sql as $$
 select jsonb_build_object('account',auth.uid(),'category',(select id from categories where kind::text=k limit 1),'kind',k,
 'original',amount,'applied',amount,'currency','NIO','date',d,'description','Coffee');
$$;
set local role anon;
select throws_ok('select * from transactions','42501',null,'Anonymous reads denied');
select throws_ok($$select save_transaction(gen_random_uuid(),0,'{}')$$,'42501',null,'Anonymous RPC denied');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000001"}',true);
select throws_ok('insert into transactions default values','42501',null,'Direct inserts denied');
select throws_ok('update transactions set account_amount_cents=1','42501',null,'Direct updates denied');
select throws_ok('delete from transactions','42501',null,'Direct deletes denied');
select throws_ok('insert into exchange_rates default values','42501',null,'Official cache is protected');
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',1,'2999-01-01'))$$,'PT400',null,'Future dates rejected');
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',1)||'{"kind":"income"}')$$,'PT422',null,'Wrong category rejected');
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',1)||'{"account":"50000000-0000-4000-8000-000000000002"}')$$,'P0002',null,'Other wallet rejected');
select save_transaction(auth.uid(),0,pg_temp.payload('expense',7000));
select throws_ok($$select save_transaction(auth.uid(),0,pg_temp.payload('expense',7000))$$,'23505',null,'No duplicate retries');
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',7000))$$,'PT402',null,'Insufficient funds rollback');
select is((select balance_cents from account_balances where id=auth.uid()),'3000','Only first debit committed');
select save_transaction('50000000-0000-4000-8000-000000000004',0,pg_temp.payload('income',7000,'2025-01-16'));
select throws_ok($$select save_transaction(auth.uid(),1,pg_temp.payload('expense',10001))$$,'PT402',null,'Historical negative closing denied despite positive current balance');
select save_transaction(auth.uid(),1,pg_temp.payload('expense',10000));
select throws_ok($$select save_transaction(auth.uid(),1,'{"delete":true}')$$,'PT409',null,'Stale delete rejected');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',7000,'2025-01-17'));
select throws_ok($$select save_transaction('50000000-0000-4000-8000-000000000004',1,'{"delete":true}')$$,'PT402',null,'Cannot remove spent income');
select is((select balance_cents from account_balances where id=auth.uid()),'0','Exact balance allowed');
select save_transaction(auth.uid(),2,'{"delete":true}');
select is((select count(*) from transactions),2::bigint,'Soft deletion hides only affected record');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',182500)||'{"account":"50000000-0000-4000-8000-000000000003","applied":5000,"source":"effective"}');
select is((select exchange_rate from transactions where exchange_rate_source='effective'),36.5,'Effective rate from actual amounts');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',10000)||'{"currency":"USD","applied":366243,"source":"bcn","rate":"36.6243","reference":"36.6243"}');
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',10000)||'{"currency":"USD","applied":366244,"source":"manual","rate":"36.6243"}')$$,'P0001',null,'Mismatched conversion rejected');
select is((select transaction_page('{"search":"coffee","start":"2025-01-01","end":"2025-02-01","offset":0}')->>'count'),'4','Search and summary respect soft deletion');
select is((select balance_cents from account_balances where currency='USD'),'0','Dollar balance isolated');
select throws_ok($$select save_transaction('50000000-0000-4000-8000-000000000004',1,pg_temp.payload('income',1000)||'{"account":"50000000-0000-4000-8000-000000000003"}')$$,'PT422',null,'Cannot move an entry across denominations');
insert into accounts(id,name,kind,icon,color,currency,opening_cents)
values ('50000000-0000-4000-8000-000000000005','Other','cash','wallet','green','NIO',0);
select save_transaction('50000000-0000-4000-8000-000000000004',1,pg_temp.payload('income',1000)||'{"account":"50000000-0000-4000-8000-000000000005"}');
select is((select balance_cents from account_balances where name='Other'),'1000','New account credited exactly once');
select is((select balance_cents from account_balances where name='Cash'),'369243','Original account no longer includes the income');
update accounts set archived=true where name='Other';
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',1)||'{"account":"50000000-0000-4000-8000-000000000005"}')$$,'PT422',null,'Archived accounts cannot receive new entries');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',1)||'{"account":"50000000-0000-4000-8000-000000000003","applied":1,"source":"manual","rate":"2"}');
select is((select balance_cents from account_balances where currency='USD'),'1','Half cent rounds up when dividing');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',1)||'{"currency":"USD","applied":2,"source":"manual","rate":"1.5"}');
select is((select balance_cents from account_balances where name='Cash'),'369245','Half cent rounds up when multiplying');
select save_transaction(gen_random_uuid(),0,pg_temp.payload('income',1,'2025-02-01')) from generate_series(1,26);
select is(jsonb_array_length(transaction_page('{"search":"","start":"2025-02-01","end":"2025-03-01","offset":25}')->'rows'),1,'Second page contains the remaining entry');
select is(transaction_page('{"search":"","start":"2025-02-01","end":"2025-03-01","offset":25}')->'totals'->0->>'income','26','Summary covers the full month independently of pagination');
update categories set archived=true where kind='expense';
select throws_ok($$select save_transaction(gen_random_uuid(),0,pg_temp.payload('expense',1))$$,'PT422',null,'Cannot use archived categories for new entries');
select set_config('request.jwt.claims','{"sub":"50000000-0000-4000-8000-000000000002"}',true);
select is((select count(*) from transactions),0::bigint,'No cross-user history');
select throws_ok($$select save_transaction('50000000-0000-4000-8000-000000000004',1,'{"delete":true}')$$,'PT409',null,'Cross-user deletion rejected');
select * from finish();
rollback;

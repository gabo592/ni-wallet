begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
insert into auth.users(id,email) values ('60000000-0000-4000-8000-000000000001','cards1@example.test'),('60000000-0000-4000-8000-000000000002','cards2@example.test');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000001"}',true);
insert into credit_cards(id,name,brand,currency,limit_cents) values(auth.uid(),'Visa','visa','USD',300000);
select throws_ok($$insert into credit_cards(id,name,currency,limit_cents) values(gen_random_uuid(),'Alias','USD',10000)$$,'23502',null,'Brand is required');
select throws_ok($$insert into credit_cards(id,name,brand,currency,limit_cents,last_four) values(gen_random_uuid(),'Alias','visa','USD',10000,'12345')$$,'23514',null,'Suffix must have four digits');
select is((select last_four from credit_cards where id=auth.uid()),null::text,'Suffix is optional');
insert into accounts(id,name,currency,opening_cents,kind,icon,color) values(auth.uid(),'Cash','NIO',1000000,'cash','wallet','green'),('60000000-0000-4000-8000-000000000003','Dollars','USD',0,'bank','bank','blue');
create function pg_temp.op(k text,c text,n bigint) returns jsonb language sql as $$
select jsonb_build_object('kind',k,'id',gen_random_uuid(),'card',case when k<>'transfer' then auth.uid() end,'origin',case when k<>'purchase' then auth.uid() end,
'destination',case when k='transfer' then '60000000-0000-4000-8000-000000000003' end,
'category',case when k='purchase' then (select id from categories where kind='expense' limit 1) end,
'date','2025-01-15','description','Test','originalCurrency',c,'postedCurrency',c,'original',n,'posted',n)
$$;
select post_card_operation(pg_temp.op('purchase','USD',60000));
select post_card_operation(pg_temp.op('purchase','NIO',1825000));
select post_card_operation(pg_temp.op('payment','NIO',365000));
select is(card_workspace()->'cards'->0->>'usd','60000','USD debt stays separate');
select is(card_workspace()->'cards'->0->>'nio','1460000','Payment reduces only NIO debt');
select is((select balance_cents from account_balances where id=auth.uid()),'635000','Payment debits the funding account');
select throws_ok($$select post_card_operation(pg_temp.op('transfer','NIO',36500)||'{"postedCurrency":"USD","posted":1000}')$$,'23514',null,'New transfers are rejected');
select is((select balance_cents from account_balances where currency='USD'),'0','Rejected transfer leaves the destination unchanged');
select is((select balance_cents from account_balances where currency='NIO'),'635000','Rejected transfer leaves the origin unchanged');
select is(transaction_page('{"start":"2025-01-01","end":"2025-02-01","search":"","offset":0}')->>'count','2','Only purchases count as expenses');
select throws_ok($$select post_card_operation(pg_temp.op('payment','NIO',10000)||'{"postedCurrency":"USD","posted":60001}')$$,'PT422',null,'Reject payment exceeding currency debt');
select is((select count(*) from card_operations),3::bigint,'Failed writes leave no entries');
select throws_ok('delete from card_operations','42501',null,'Ledger immutable');
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000002"}',true);
select is(jsonb_array_length(card_workspace()->'cards'),0,'Card isolation');
select is(jsonb_array_length(card_workspace()->'operations'),0,'History isolation');
select throws_ok($$select post_card_operation(pg_temp.op('purchase','USD',10)||'{"card":"60000000-0000-4000-8000-000000000001"}')$$,'42501',null,'Cross-user purchases rejected');
with changed as (update credit_cards set name='Other owner' returning id)
select is(count(*),0::bigint,'Another owner cannot edit the card') from changed;
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000001"}',true);
update credit_cards set next_cutoff='2027-01-15', next_payment='2027-02-05', reported_usd_cents=15000, previous_usd_cents=5000 where id=auth.uid();
select is(card_workspace()->'cards'->0->>'reported_usd_cents','15000','Reported balance is available to the owner');
select is(card_workspace()->'cards'->0->>'previous_usd_cents','5000','Previous cutoff debt is recorded separately');
select is(card_workspace()->'cards'->0->>'usd','60000','Reported balance does not change ledger debt');
update credit_cards set next_payment='2027-01-14' where id=auth.uid();
select is(card_workspace()->'cards'->0->>'next_payment','2027-01-14','Payment and cutoff recur independently');
select throws_ok($$update credit_cards set user_id=gen_random_uuid()$$,'42501',null,'Card ownership cannot be edited');
select ok(set_card_deleted(auth.uid(),true),'Owner can remove card');
select isnt((select deleted_at from credit_cards where id=auth.uid()),null::timestamptz,'Deletion records a timestamp');
select throws_ok($$select post_card_operation(pg_temp.op('purchase','USD',100))$$,'PT409',null,'Deleted card rejects new purchases');
select is((select count(*) from card_operations where card_id=auth.uid()),3::bigint,'Existing operations remain linked');
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000002"}',true);
select ok(not set_card_deleted('60000000-0000-4000-8000-000000000001',false),'Other owner cannot restore card');
select set_config('request.jwt.claims','{"sub":"60000000-0000-4000-8000-000000000001"}',true);
select ok(set_card_deleted(auth.uid(),false),'Owner can restore card');
select is((select deleted_at from credit_cards where id=auth.uid()),null::timestamptz,'Restored card is active');
select * from finish();
rollback;

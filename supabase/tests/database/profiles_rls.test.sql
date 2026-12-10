begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();

select has_table('public', 'profiles', 'Profiles table exists');
select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'Profiles has RLS enabled');

insert into auth.users (id, email, raw_user_meta_data) values
  ('10000000-0000-0000-0000-000000000001', 'alice@example.test', '{"display_name":"  Alice  ","default_currency":"INVALID","role":"admin"}'),
  ('10000000-0000-0000-0000-000000000002', 'bob@example.test', '{}'),
  ('10000000-0000-0000-0000-000000000003', 'invalid@example.test', '{"display_name":{"invalid":true}}'),
  ('10000000-0000-0000-0000-000000000004', 'blank@example.test', '{"display_name":"  \t  "}'),
  ('10000000-0000-0000-0000-000000000005', 'long@example.test', jsonb_build_object('display_name', repeat('x', 81)));

select is((select count(*) from public.profiles where id::text like '10000000-%'), 5::bigint,
  'Auth trigger creates one profile per identity');
select is((select display_name from public.profiles where id = '10000000-0000-0000-0000-000000000001'),
  'Alice', 'Auth trigger trims display names');
select is((select count(*) from public.profiles where id::text like '10000000-%' and display_name is null),
  4::bigint, 'Missing, malformed, blank and oversized names do not block registration');
select results_eq(
  $$select default_currency, locale, timezone from public.profiles where id = '10000000-0000-0000-0000-000000000001'$$,
  $$values ('NIO'::text, 'es-NI'::text, 'America/Managua'::text)$$,
  'Preferences use safe defaults instead of untrusted metadata');

select ok(not has_function_privilege('authenticated', 'public.handle_new_user_profile()', 'EXECUTE'),
  'Authenticated clients cannot execute the signup trigger function');
select ok(not has_function_privilege('anon', 'public.handle_new_user_profile()', 'EXECUTE'),
  'Anonymous clients cannot execute the signup trigger function');

set local role anon;
select throws_ok($$select * from public.profiles$$, '42501', null,
  'Anonymous clients cannot read profiles');
select throws_ok($$update public.profiles set display_name = 'Anon'$$, '42501', null,
  'Anonymous clients cannot update profiles');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select results_eq($$select id from public.profiles$$,
  $$values ('10000000-0000-0000-0000-000000000001'::uuid)$$,
  'Users can only read their own profile');
select lives_ok($$update public.profiles set display_name = 'Alice Updated', default_currency = 'USD',
  locale = 'en-US', timezone = 'UTC' where id = '10000000-0000-0000-0000-000000000001'$$,
  'Users can update their own name and preferences');
select is((select display_name from public.profiles), 'Alice Updated', 'Own updates persist');
select ok((select updated_at > created_at from public.profiles), 'Database maintains updated_at');
select results_eq($$update public.profiles set display_name = 'Intruder'
  where id = '10000000-0000-0000-0000-000000000002' returning id$$,
  $$select null::uuid where false$$, 'Users cannot update another profile');

select throws_ok($$insert into public.profiles (id) values ('10000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'Users cannot insert profiles directly');
select throws_ok($$delete from public.profiles where id = '10000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'Users cannot delete profiles directly');
select throws_ok($$update public.profiles set id = '10000000-0000-0000-0000-000000000099'$$,
  '42501', null, 'Users cannot change profile identity');
select throws_ok($$update public.profiles set created_at = now()$$,
  '42501', null, 'Users cannot change created_at');
select throws_ok($$update public.profiles set updated_at = now()$$,
  '42501', null, 'Users cannot change updated_at');
select throws_ok($$update public.profiles set display_name = ''$$,
  '23514', null, 'Empty display names are rejected');
select throws_ok($$update public.profiles set display_name = E' \t '$$,
  '23514', null, 'Whitespace-only display names are rejected');
select throws_ok($$update public.profiles set display_name = repeat('x', 81)$$,
  '23514', null, 'Oversized display names are rejected');
select throws_ok($$update public.profiles set default_currency = 'ZZZ'$$,
  '23514', null, 'Unsupported currencies are rejected');
select throws_ok($$update public.profiles set locale = 'invalid'$$,
  '23514', null, 'Unsupported locales are rejected');
select throws_ok($$update public.profiles set timezone = 'Invalid/Timezone'$$,
  '23514', null, 'Invalid timezones are rejected');
select throws_ok($$update public.profiles set timezone = 'CST'$$,
  '23514', null, 'Ambiguous timezone abbreviations are rejected');
select lives_ok($$update public.profiles set display_name = null$$,
  'Display names remain optional');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select results_eq($$select id from public.profiles$$,
  $$values ('10000000-0000-0000-0000-000000000002'::uuid)$$,
  'A second user only sees their own profile');
select is((select display_name from public.profiles), null::text,
  'Cross-user update did not modify the second profile');

select set_config('request.jwt.claims', '{}', true);
select is((select count(*) from public.profiles), 0::bigint,
  'A missing identity cannot read profiles even with the authenticated role');
reset role;

delete from auth.users where id = '10000000-0000-0000-0000-000000000001';
select is((select count(*) from public.profiles where id = '10000000-0000-0000-0000-000000000001'),
  0::bigint, 'Deleting an Auth identity cascades to its profile');
select throws_ok($$insert into public.profiles (id) values ('10000000-0000-0000-0000-000000000099')$$,
  '23503', null, 'A profile cannot exist without an Auth identity');

select * from finish();
rollback;

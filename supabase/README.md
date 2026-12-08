# Supabase backend

This directory will version local configuration, SQL migrations, RLS policies, and test data. No remote project has been connected and no schema has been defined yet.

When starting backend development, initialize the environment with Supabase CLI and create migrations in `supabase/migrations/`. Add `seed.sql` when development data is available. Do not include real personal data or credentials.

Every table containing user data requires RLS and explicit policies for allowed operations. Test isolation between two users, including Storage. Do not use a privileged key for routine user operations.

Transfers and other writes that must complete together are implemented as Postgres transactions, exposed through RPC when appropriate. Define currency and precision explicitly; avoid floating-point monetary calculations without a precision strategy.

Generate `types/database.ts` from the real schema using Supabase CLI and apply `Database` to the clients in `lib/supabase`. Do not invent tables or types to fill out the structure. SQL functions with elevated privileges require a review of permissions and `search_path`.

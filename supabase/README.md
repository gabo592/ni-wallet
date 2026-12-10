# Supabase backend

This directory versions SQL migrations and pgTAP tests. Migrations are not automatically applied to a remote project.

## Login

The login hook awaits the server action and uses React Hook Form's isSubmitting for pending UI. The action validates input, calls signInWithPassword with the per-request SSR client, and returns a status or a safe error message. Session cookies are written on the server; no user records or tokens are serialized to the client. Invalid credentials use a single message for unknown accounts and wrong passwords. Unconfirmed emails and rate limits have dedicated messages. Successful login clears the password, shows a success toast, and navigates to /.

## Profiles

The registration form calls `features/auth/server/actions.ts` through its async hook. The action validates the complete form again and sends only email, password, and `options.data.display_name` to Supabase Auth. The profile is created by the database trigger, not a second application write. Responses contain only a status and safe validation/error messages; sessions and tokens remain in the server client's cookie flow.

If Auth returns no session, the form shows an informational email-confirmation message. This response deliberately does not claim that a new account was created: Auth can obfuscate existing accounts. With a session, the hook shows success and navigates to `/`. `isSubmitting` covers the awaited action and an in-flight guard prevents concurrent calls. Configure confirmation emails, Site URL and allowed redirect URLs in Supabase Auth; the email-confirmation callback remains separate from this signup implementation.

Unit tests mock Auth responses for confirmation, active sessions, provider errors and transport failures. The default Playwright suite only submits invalid registration data, so it never creates accounts or sends emails against a configured remote project.

`migrations/20261210000000_create_profiles.sql` creates `public.profiles`, linked to `auth.users.id` with cascading deletion. It also backfills existing identities. New identities receive a profile atomically through an Auth insert trigger.

- Optional `display_name`: 1–80 characters with no leading/trailing whitespace. Signup metadata uses the `display_name` key; absent, malformed, blank or oversized values become `NULL`. Other metadata is ignored.
- Initial supported currencies: `NIO`, `USD`; locales: `es-NI`, `en-US`. Defaults: `NIO`, `es-NI`, `America/Managua`. Expand the constraint lists through a migration when the app supports more values.
- Timezones must exist in PostgreSQL's timezone catalog and contain `/`, or be `UTC`. Ambiguous abbreviations are rejected.
- Dates are database-managed. Currency is a preference; changing it does not convert financial records.
- RLS permits authenticated users to select/update only their own row. Column grants permit updates only to name and preferences. Clients cannot insert/delete profiles, change identity/dates, or invoke trigger functions. Account deletion belongs to the Auth lifecycle.
- The signup trigger is `SECURITY DEFINER` with an empty `search_path` and qualified table names. It runs with the migration owner's privileges; unexpected database errors roll back signup rather than leave a missing profile.

## Remote migrations

The installed Supabase CLI v3 targets the local stack by default. The package scripts use `--remote` explicitly to target the linked project. `config.toml` configures the local stack; its `project_id` does not select the hosted database. The project link is stored under the ignored `.temp/` directory and must be established on each checkout/machine.

```sh
pnpm db:login
pnpm db:link
pnpm db:migrations
pnpm db:push:dry
pnpm db:push
```

`db:link` selects the project reference declared in `package.json`. `db:migrations` compares local files with remote history; `db:push:dry` previews pending migrations without applying them; `db:push` applies them remotely. Keep access tokens and database passwords outside committed files and pass any requested credentials through the CLI prompt or supported environment variables.

Use `pnpm db:migrate:local` to apply migrations to the local stack. Database tests continue to run locally.

## Local verification

Local configuration is versioned in `config.toml` (PostgreSQL 17). With Docker running, start the local stack with `supabase start`; the first run downloads images and applies migrations. Seeds are disabled until real development fixtures exist. To apply subsequent pending migrations to the **local** database and test:

```sh
supabase migration up --local
supabase db lint --local
supabase test db
```

`tests/database/profiles_rls.test.sql` runs in a rolled-back transaction and checks profile creation, defaults, metadata handling, validation, cross-user isolation, column permissions, and cascading deletion. Do not run fixture tests against production. No remote migration is executed by these local commands.

Local verification: the migration was applied on PostgreSQL 17; all 33 profile/RLS assertions passed and `supabase db lint --local` reported no schema errors. This does not validate a remote Supabase project.

Add `seed.sql` only when development data is needed. Do not include real personal data or credentials.

Every table containing user data requires RLS and explicit policies for allowed operations. Test isolation between two users, including Storage. Do not use a privileged key for routine user operations.

Transfers and other writes that must complete together are implemented as Postgres transactions, exposed through RPC when appropriate. Define currency and precision explicitly; avoid floating-point monetary calculations without a precision strategy.

Generate `types/database.ts` from the real schema using Supabase CLI and apply `Database` to the clients in `lib/supabase`. Do not invent tables or types to fill out the structure. SQL functions with elevated privileges require a review of permissions and `search_path`.

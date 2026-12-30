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

`features/profile` implements `/profile`. Its action verifies identity with `getUser()`, validates the name and optional image again, and changes only `display_name` and `avatar_path` on the verified user's row. Empty names are stored as `NULL`. Email, credentials, identity, timestamps and preferences cannot be changed through this action. The private layout is revalidated after saving.

## Private avatars

`20261210010000_profile_avatars.sql` adds nullable `profiles.avatar_path` and the private `avatars` bucket configuration. Existing users and future signups receive no image by default. Stored references are relative object paths `<user_id>/<uuid>.webp`; external URLs, signed URLs and another user's paths are rejected by a CHECK constraint. Auth metadata images are not copied or used as defaults.

The bucket is private, limited to 2 MB per object and JPEG/PNG/WebP MIME types. Operation policies allow authenticated clients to select/insert/update/delete within their own user-id folder. `20261210011000_avatar_owner_guard.sql` adds a restrictive guard so an unrelated broad permissive policy cannot expose avatars across users or to anonymous clients. The app uses the public key with the user's session, never a privileged key for uploads or profile writes.

Images enter through an awaited Server Action with a 3 MB request-body limit, leaving room for multipart overhead around the 2 MB file limit. Sharp decodes the image, rejects unsupported/corrupt data or inputs exceeding 16 million pixels, strips metadata and outputs a square WebP of at most 512×512. Storage filenames are generated on the server. Signed URLs are generated with the user's session for one hour, are not stored in the DB and are renewed on server reads/reload. A signed URL remains a bearer link until expiry; deleting the underlying object invalidates it. Do not log these URLs.

The action uploads a new unique object before a conditional DB update. It compares the previous avatar path to detect concurrent changes, deletes the new object if the write fails and only deletes the old object after the new reference is saved. Storage and Postgres are separate systems: compensation is awaited, and a failed post-save cleanup/signing produces a warning without deleting the saved image. A failed cleanup can leave an unreferenced object in the owning folder; it must be removed through the Storage API, never by deleting Storage table metadata directly. A future account-deletion workflow must remove owned Storage objects before deleting the Auth identity.

Both avatar migrations were applied to the linked project after local verification; generated types were then regenerated from that remote schema. No remote test accounts/files were created. Local pgTAP runs now cover 57 assertions across profiles and Storage, including a deliberately broad temporary policy that the restrictive guard must defeat. Real local API/browser checks cover upload, signed/public access, cross-user and anonymous isolation, normalization, replacement, removal and invalid-image preservation.

References: [Storage access control](https://supabase.com/docs/guides/storage/security/access-control), [private asset URLs](https://supabase.com/docs/guides/storage/serving/downloads), [createSignedUrl](https://supabase.com/docs/reference/javascript/storage-from-createsignedurl).

## Remote migrations

The installed Supabase CLI v3 targets the local stack by default. The package scripts use `--remote` explicitly to target the linked project. `config.toml` configures the local stack; its `project_id` does not select the hosted database. The project link is stored under the ignored `.temp/` directory and must be established on each checkout/machine.

Replace the `<PROJECT_ID>` placeholders in `db:link` and `db:types` with the intended project before using them. `db:sync` executes remote push and then generates types; it changes the remote database and is not a dry-run.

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

Use Postgres transactions for writes that must complete together. Transfers are still pending. Define currency and precision explicitly; avoid floating-point monetary calculations without a precision strategy.

Generate `lib/supabase/types.ts` from the real schema using `pnpm db:types` and apply `Database` to browser, server and proxy clients. Check the project placeholder in that script first. Do not invent tables or types to fill out the structure. SQL functions with elevated privileges require a review of permissions and `search_path`.

## Configuration and test boundaries

The app URL and publishable key must belong to the same intended project as the dashboard, linked migrations and generated schema. An app pointing to a different project can report email confirmation while the expected dashboard remains empty. Restart development after environment changes; Next.js public variables in an existing production build require recompilation, not just runtime overrides. Do not print keys or whole Auth responses during diagnostics.

Email delivery depends on the hosted Auth configuration. The default Supabase email service restricts recipients; inspect SMTP/provider settings and actual Auth errors rather than treating an informational signup result as proof of delivery. See the [official SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp). The confirmation callback is still pending.

Do not create remote users as part of routine unit/E2E checks. Real integration fixtures must explicitly target local Supabase and use a local build, synthetic accounts and cleanup; then stop temporary services while preserving data and restore the normal build environment. The local signup/login checks verified session persistence and the trigger's display name. Keep these results separate from remote verification.

For new modules, follow [feature architecture](../features/README.md), [auth behavior](../features/auth/README.md), and [testing conventions](../tests/README.md). Every private operation must verify identity/resource permissions independently of the proxy; every user-data table needs operation-specific RLS tests. Public signup/login actions intentionally accept unauthenticated visitors.

## Financial accounts

Migration `20261216000000_create_accounts.sql` creates `public.accounts` and enums for account type, currency, color and icon. Authenticated clients can read their own rows. The owner defaults to `auth.uid()`. Column grants allow editing only name, type, icon, color and archive status. Clients cannot delete rows or change ownership, currency or opening balance. Each mutation is a single statement. The primary key prevents repeated inserts for one draft.

Opening balances range from 0 to 999,999,999,999.99 NIO or USD. Inputs accept a point or comma and at most two decimal places without grouping. Excess precision is rejected. Each balance fits in a safe JavaScript integer in cents and is stored as Postgres bigint. Active totals use BigInt independently per currency. For example, archiving a C$ 10 account leaves a US$ 5 total unchanged and reduces the active NIO total by exactly C$ 10.

Run `pnpm db:migrate:local` and `pnpm exec supabase test db` with the local stack running. The account types were generated from the migrated local schema. Apply the migration separately to each deployment target.

## Categories

Migration `20261220000000_create_categories.sql` seeds five expense and three income categories per existing profile. A restricted trigger on profile creation seeds new users in the signup transaction. Each row belongs to one user. RLS and column grants restrict reads and writes to the owner, prevent deletion and keep type and ownership immutable. Names are trimmed by the app, limited to 60 characters, and unique per owner and type ignoring case, including archived rows. Run the migration before deploying the route. Generated types reflect the local public schema.

## Transactions and public rates

Apply `20261221000000_create_transactions.sql` after the categories migration. The transaction table has owner-only reads for active entries and no client write grants. The restricted `save_transaction` RPC checks the verified owner, locks accounts in UUID order, verifies category and currency, checks the revision, and rejects any negative daily closing for either affected account. The invoker view `account_balances` returns exact text balances. `transaction_page` returns a single snapshot of options, the selected page and per-currency totals. The profile timezone determines today.

The shared public `exchange_rates` table stores BCN observations by date. Authenticated users may read it. Set the optional server-only `BCN_CACHE_WRITE_KEY` to the matching Supabase project secret key only in the deployment secret store to enable server ingestion of verified public quotes. Never use a public prefix. The isolated writer sends only dates and rates, ignores conflicts and never handles private records. With no writer configured, the application still reads existing observations and caches public lookups through Next.js. Saved movements never depend on later lookups or cache availability.

## Credit cards

Apply the cards and transfers migrations in order, including `20261222000200_card_identity.sql`. Existing cards receive the neutral `other` brand. New registrations must specify the brand. The optional `last_four` column accepts SQL NULL or four ASCII digits. The owner-scoped card workspace exposes these fields for display.

## Monthly budgets

`public.monthly_budgets` stores one limit per owner, month, expense category and currency. RLS scopes reads, edits and deletions to the owner and permits new limits only for active expense categories the owner can access. Only the amount is editable. `public.budget_month` reads both ledgers under the user's session and returns exact limits and spending as integer-cent strings. See `supabase/tests/database/budgets_rls.test.sql` for currency, date, lifecycle and authorization cases.

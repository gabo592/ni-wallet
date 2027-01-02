---
name: ni-wallet-engineering
description: Mandatory engineering standards for every contribution to Ni Wallet. Read this skill before planning, implementing, reviewing, or verifying any repository change.
---

# Ni Wallet engineering standards

Read this skill at the start of every repository task. Apply the repository-wide rules and every section relevant to the task throughout planning, implementation, review, and verification. Use the root README for product behavior and apply relevant installed specialist skills.

- Preserve local changes, use the pnpm version pinned in package.json, and keep the scope focused. Reuse existing components and patterns. Add dependencies only for a concrete need.
- Write UI copy and metadata in Spanish. Write comments, developer diagnostics, test titles and technical agent documentation in English. Keep assertions against Spanish product copy in Spanish.
- Read the relevant installed Next.js guide under node_modules/next/dist/docs/ before writing code. Use installed types and version-matched guides when checking framework APIs.

## Git and pull requests

1. Before editing, use GitHub CLI to verify the latest commit on remote main. Fetch and fast-forward local main, then remove stale local branches whose work has been merged. Verify squash merges through their PRs and preserve branches with unpublished work.
2. Always create a new branch from the updated main and do all work there.
3. When the changes are ready and verified, ask: "May I publish the changes?" Wait for approval before creating an English-language commit, pushing the branch, and opening a pull request targeting main.
4. After opening the pull request, ask the user to confirm whether they merged it or want you to verify the checks and merge it. Wait for that decision.

## Architecture and dependencies

Feature-based architecture with lightweight internal layers. Keep directories at the project root; do not migrate to `src/` without a concrete reason.

```text
app/                        Routes, layouts, metadata, loading states, and error boundaries
  (private)/                App routes; the app entry remains at /
  (public)/                 Only auth routes are public for now
  providers.tsx             Shared client providers
features/<module>/          UI and logic for each feature
  ui/                       Screens and feature-specific presentation
  hooks/                    Client interaction, form and async coordination
  models/schemas.ts         Zod validation shared with the server
  models/types.ts           Form types and discriminated action results
  server/queries.ts         Server-side reads
  server/actions.ts         Server Actions and mutation coordination
components/ui/              shadcn primitives without business logic
components/common/          Shared UI, theme providers, and ModeToggle
components/layout/          Navigation and visual structure, when implemented
hooks/                      Shared client hooks without feature dependencies
lib/supabase/               Browser/server clients, configuration, and session refresh
lib/auth/                   Verified identity and requireUser
lib/                        Shared infrastructure and utilities
lib/supabase/types.ts       Database types generated from the real Supabase schema
types/                      Shared types only when a concrete need exists
supabase/                   Migrations, RLS policies, and seed data when implementing the backend
proxy.ts                    Session refresh entry point for explicitly matched routes
```

- `app` composes `features`; `features` uses `lib` and shared components. Infrastructure and shared components must not depend on `app` or `features`. ESLint restricts these imports through aliases; respect the same boundaries with relative paths.
- Create modules and directories when they have an implementation. Use the root README for feature status. Avoid placeholder CRUD operations, routes, and schemas.
- Keep `page.tsx` thin and server-rendered: import and render the corresponding feature `*Screen`. Screens can be Server or Client Components according to their needs; do not mark an entire route client-side just to use a form.
- Follow `UI → custom hook → models / server / utilities`. UI renders components and binds hook outputs. Hooks own form state, event handlers, visibility toggles, async coordination, toasts and navigation. Server Actions own validation, authentication/authorization and backend mutations. Static composition does not need a hook that only returns constants.
- Do not put Supabase calls, mutation orchestration or financial logic in visual components. Create feature directories only when implemented; small internal visual subcomponents may live next to their screen.
- Avoid circular dependencies, imports of other modules' internal implementations, and barrel files that mix server and client modules. Extract shared logic only when a real need exists.
- Do not add generic repositories, dependency injection containers, or layers that only forward SDK calls.

## Rendering, state, and validation

- Use Server Components for initial data loading and Client Components for interaction. Use `server-only` for data access and private utilities; use `'use server'` in Server Action files.
- Keep filters, search, and pagination state in the URL; keep transient state local to React. Do not add Zustand or TanStack Query until a concrete need justifies them.
- Zod, React Hook Form and `@hookform/resolvers` are installed. Share validation schemas between hooks and Server Actions, and validate again on the server even when the client already validated. Use current Zod APIs such as `flattenError(error)` instead of deprecated instance `.flatten()`.
- For forms, use an async hook submit handler that awaits the Server Action and expose `formState.isSubmitting` as `pending`. Disable submit while pending, show loading feedback and guard concurrent calls. Do not start detached async work that finishes after `isSubmitting` resets. Do not add React Query or a second loading state for a simple form mutation.
- Required fields are marked with `*`, explained in visible copy and exposed with `aria-required`; connect labels and field errors through `htmlFor` and `aria-describedby`, and set `aria-invalid`. Do not show required errors on initial render. Registration validates required fields on blur and submit; its email deliberately validates on blur/submit, never while typing, including after an error. Revalidate confirmation when a previously touched confirmation depends on a changed password. Optional empty fields must remain valid according to their schema.
- Return discriminated, serializable action results with safe messages and optional field errors. Hooks apply field errors through React Hook Form and handle transport failures separately. Prefer `switch` for provider error codes and result variants; keep simple guard clauses as `if`.
- With `cacheComponents` enabled, read session/cookies at request time. Add appropriate Suspense/loading boundaries according to local guides; do not use a shared cache for identity or private financial data.
- Return only fields required by the UI. Do not serialize sessions, tokens, or full records unnecessarily.

## UI and feedback

- Use installed shadcn components, based on Base UI, for available UI patterns: `Card`, `Field`, `InputGroup`, `Input`, `Button`, `Separator`, etc. Do not recreate a library component from scratch with Tailwind. If missing, use its official registry/docs and install the shadcn component or ask the owner to install it. Custom Tailwind composition is appropriate for app-specific screens and layout.
- Keep form Controllers inside `FieldGroup`; each Controller renders a `Field` with its label, control, description and error. Group related sections with `FieldSet`/`FieldLegend`. Wrap form actions in a `Field` with an explicit horizontal/responsive orientation instead of an ad hoc div; preserve mobile-first button layouts.
- Use stable, descriptive `id` and `data-test-id` attributes on app-owned UI elements. Preserve established selectors. Existing Sonner `testId` and Testing Library fixtures use `data-testid`; do not confuse it with `data-test-id` or silently rename selectors. Prefer these stable identifiers when locating app elements in tests; use accessible roles/names when verifying semantics or library primitives.
- Sonner's shadcn `Toaster` lives in the root layout inside the theme provider and has `richColors`. Feedback is toast-only for auth outcomes: do not restore `submissionMessage` state or an inline result block. Inline field validation remains visible. Use explicit intentions (`toast.info`, `toast.success`, `toast.error`, `toast.warning`); no toast on each keystroke or blur. Reuse a stable toast id and `testId` for each form.
- Build mobile first: start with the small-screen layout, then extend it at larger breakpoints. Use the installed shadcn Sidebar for private navigation, with a mobile Sheet and desktop collapse; add only implemented modules. Preserve system/light/dark themes and review responsive screens in both themes on mobile and desktop. Login remains one column. Registration uses one column on small screens and two at `lg`; an odd last field spans both columns. Keep submit and navigation outside the field grid so they span the full form width. Test both even and odd field counts when modifying this behavior.

## Supabase, authentication, and financial data

- Use `@supabase/ssr` and `@supabase/supabase-js`. Separate clients live in `lib/supabase/client.ts` and `server.ts`; create the server client per request, never as a global singleton.
- Public variables: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. They must come from the same intended project, which must also match the dashboard, linked migration target and generated types. Never put secret/service_role keys in public variables, client code, logs, documentation or committed environment files.
- The app entry at `/` is private and redirects unauthenticated visitors to `/auth/login`. Only `/auth` and its subroutes are public pages for now. Operations using Supabase must fail clearly when variables are missing. Do not replace missing configuration with fake data.
- `proxy.ts` refreshes sessions for app and auth routes. Its matcher excludes Next.js internals, Vercel metrics, image/document assets, metadata and PWA resources. Keep these resources outside auth redirects. Public auth paths must match `/auth` or `/auth/`, never a loose prefix such as `/authentication`.
- Preserve refreshed cookies and cache prevention headers when constructing proxy responses. When returning a redirect or another response, copy the relevant cookies and headers.
- Never authorize based only on `getSession()`. `getCurrentUser()` uses `getUser()` to verify identity; `requireUser()` rejects unauthenticated users. Check identity for every private read/mutation and permissions for the resource; the proxy or a layout does not replace authorization.
- RLS is mandatory for user data, with policies for each allowed operation. Storage requires its own policies. Use the public key with the user's session; do not use privileged keys for routine CRUD operations.
- Version SQL migrations. Generate `lib/supabase/types.ts` from the real schema and use `Database` with browser, server and proxy clients. Do not invent backend types or hand-edit generated types.
- Signup calls `auth.signUp` and sends only email/password plus `options.data.display_name`; never persist confirmation passwords or perform a second client/server insert into `profiles`. The Auth trigger creates the profile atomically. A response without a session uses an informational confirmation message without guaranteeing a newly created account or delivered email (Supabase can obfuscate existing users). With a session, show success, clear password fields, replace navigation to `/` and refresh. Login uses `signInWithPassword`; do not expose whether an unknown account or a wrong password caused invalid credentials.
- `public.profiles` uses `auth.users.id` as PK/FK with cascading deletion. RLS and column grants permit users to read/update only their own name/preferences; clients cannot insert/delete profiles or modify identity/timestamps. Trigger functions have a fixed empty `search_path`; the signup trigger is `SECURITY DEFINER` with restricted execution. Verify field constraints and lifecycle against migrations.
- With the installed CLI, database commands default to local unless given `--remote`; `db:push`/`db:push:dry`/`db:migrations` target the linked remote, and `db:migrate:local` targets local. `config.toml` project_id is not the hosted project selector. Check placeholders in `db:link`/`db:types` before use; `db:sync` applies remote changes and is not a verification command. Inspect CLI help if versions change; do not infer the target from past CLI behavior.
- Do not run test signup/login fixtures against production. Use mocked actions/provider responses for unit tests and invalid inputs for the default E2E suite. For real integration checks, explicitly target local Supabase, build with local public variables, use synthetic accounts, clean them up, and stop temporary servers/containers afterward while preserving data. Public Next.js variables are fixed at build time: runtime overrides alone do not retarget an existing build. Never print credentials, sessions or full Auth responses.
- Movements use the owner-scoped `save_transaction` RPC and invoker reads. Preserve original and posted cents and historical NIO per USD rates. Check every affected daily closing, including edits and soft deletions. Shared rate caching is for public data only. Check the root README for product rules.
- Financial operations involving multiple writes must be atomic in Postgres/RPC. Define currency, precision, and an amount representation strategy; do not use uncontrolled floating-point arithmetic for financial calculations.

## SEO and PWA

- Identity and URL configuration live in `lib/site.ts`. Priority: explicit `SITE_URL`, then `VERCEL_PROJECT_PRODUCTION_URL`. Vercel Preview/Development deployments are not indexed. Avoid temporary deployment URLs as canonicals.
- Maintain metadata per public route and include only real public pages in the sitemap. Future private routes require authentication and `noindex`; robots.txt does not protect data.
- The primary manifest is `app/manifest.ts`; keep the compatibility copy `public/docs/manifest.json` synchronized when identity changes.
- The production service worker only caches the offline screen. Do not cache financial responses, sessions, or private APIs. The app does not yet support offline financial management.
- Keep private and auth routes on noindex. Keep the sitemap empty until there are indexable public product pages. Preserve theme controls on auth screens and in the private user menu.

## Feature implementation safeguards

- Configure module navigation in components/layout/sidebar-items.ts. Keep the shell independent of Auth and data access. Preserve Base UI semantics and existing responsive behavior.
- Keep shared hooks independent of routes and features. Reuse use-guarded-submit for awaited form submissions. Browser subscriptions need an SSR-safe snapshot and cleanup on unmount.
- For profile changes accept image files through validated FormData and derive paths from verified identity and server-generated UUIDs. Preserve the 3 MB request limit, 2 MB input limit and 16-million-pixel decode limit. Normalize to metadata-free WebP up to 512×512. Revoke local preview URLs when no longer needed.
- Preserve the private avatars bucket, owner-folder policies and restrictive ownership guard. Store only relative paths and sign them on server reads for one hour. Keep signed URLs out of logs and persistence. Compare the previous path before updating the profile, compensate failed writes by removing the new object, and delete the old object only after the update. Report post-save cleanup failures as warnings. Use the Storage API for cleanup and revalidate the private layout after saving.
- Keep account pagination stable across SDK row limits. Reuse draft UUIDs for retries and preserve revision checks for stale movement edits and deletes. Preserve owner-scoped RPC writes, invoker reads, deterministic lock ordering and atomic validation.
- Restrict the optional server-only BCN_CACHE_WRITE_KEY to the isolated public-rate writer. Send only the calendar date to the BCN service. Scope the supplemental certificate to that host and preserve TLS verification. Review the intermediate before September 2030 or when the issuer changes.
- Preserve safe-area layout and theme-dependent system bars. Verify installation and offline navigation on supported browsers or devices when changing PWA behavior.

## Financial implementation and verification

- Read the affected product rules, migrations and tests. Identify ownership, currencies, effective dates, affected balances and reporting periods. Confirm unresolved policies for debits, fees, credit, refunds and valuation when they affect the requested change.
- Use exact arithmetic across parsing, persistence, RPC transport and aggregation. Verify SDK serialization, preserve historical values and keep localized formatting separate. Keep currency attached to amounts and group totals by currency. Preserve calendar dates and use inclusive start and exclusive end for timestamp periods in the reporting timezone.
- Verify access to every referenced record, including both transfer accounts. Recheck balance-dependent conditions in the write transaction. Check consistency after retries, concurrent submissions, partial failures, edits, reversals and deletions.
- Test fractional arithmetic, precision boundaries, serialization, rollback, duplicate submissions, concurrent debits and unauthorized destinations. For reports check adjacent periods at midnight, changed preferences, mixed currencies and reconciliation against known movements.

## Local integration commands

- Start local Supabase, apply migrations with pnpm db:migrate:local, then run pnpm exec supabase db lint --local and pnpm exec supabase test db. Build against the corresponding local public variables for real integration tests.
- Enable authenticated E2E flows with LOCAL_CATEGORIES_E2E=1 and/or LOCAL_MOVEMENTS_E2E=1 and the process-only local admin key LOCAL_SUPABASE_TEST_KEY. Set VERIFY_BCN=1 to require the historical quote for January 15, 2025. The regular authenticated movement flow supports manual entry when BCN is unavailable.
- For PWA verification, run a production build on localhost or HTTPS. Inspect the manifest and service worker, reload until controlled, then go offline and verify navigation shows the offline screen.

## Test organization and conventions

- Unit and component tests use Vitest and Testing Library, configured in `vitest.config.mts`; E2E flows use Playwright, configured in `playwright.config.ts`. Profile/RLS tests already use pgTAP and Supabase CLI in `supabase/tests/database/`.
- Write all `describe`, `it`, and `test` titles in English, including parameterized cases and Playwright suites. Group related cases with descriptive `describe` blocks (`test.describe` in Playwright). Keep assertions against Spanish user-facing copy in Spanish so they match the actual product.
- Place unit and component tests in a `tests/` directory inside the same directory as the source file. Always use the plural name `tests`, not `test` or `specs`.
- Create each `tests/` directory only when real tests exist. A directory that only groups subdirectories does not need its own `tests/`; if it contains testable source files, their tests belong in its own `tests/`.
- Each test file must preserve the source file's exact base name and extension, inserting `.test` before the extension. Examples: `actions.ts` → `tests/actions.test.ts`; `button.tsx` → `tests/button.test.tsx`.
- Preserve the original extension: a `.tsx` source requires `.test.tsx` tests; a `.ts` source requires `.test.ts` tests. Do not use `actions.test.tsx` to test `actions.ts`. If a test for a `.ts` file needs JSX helpers, extract that JSX into a `.tsx` helper and keep the test in `.ts`.
- Do not combine tests for multiple source files in a single test file. For example, `button.tsx` and `avatar.tsx` require `tests/button.test.tsx` and `tests/avatar.test.tsx`; do not create `components.tests.tsx` or an equivalent aggregate. Shared helpers and fixtures are allowed, but must not become suites grouping different source files.
- Audit test correspondence separately from coverage: a source can reach 100% through another suite and still lack its own required test file. Check every testable source, exact basename/extension, correct local `tests/` directory, and orphan/misnamed suites. Pure type-only modules do not need artificial runtime tests; modules with runtime constants or behavior do. Keep separate suites per source file even for shadcn primitives.
- Test actual behavior: schema boundaries; blur and submit validation; dependent fields; pending/disabled state; concurrent-submit guards; transport/provider errors; action field errors; toast intent; navigation; password cleanup and visibility; no serialized tokens. Mock network/action boundaries, not the source under test, and never claim a unit mock verifies live Auth, email delivery or RLS. Static route composition can mock its feature screen; test the screen separately.
- Reserve root `tests/` for `setup.ts`, shared helpers/fixtures, and `e2e/`, plus tests for source files located directly at the project root (for example, `proxy.ts` → `tests/proxy.test.ts`). Do not create a global mirror of the project tree for unit or component tests.
- E2E tests live in `tests/e2e/*.spec.ts` and are named after flows, for example `auth.spec.ts`. SQL tests live in `supabase/tests/database/*.test.sql`. These tests cover flows or policies and are not subject to a one-to-one mapping to a TypeScript file.

```text
features/transactions/
  models/
    schemas.ts
    types.ts
    tests/
      schemas.test.ts
  ui/
    transaction-form.tsx
    tests/
      transaction-form.test.tsx
  hooks/
    use-transaction-filters.ts
    tests/
      use-transaction-filters.test.ts
tests/
  setup.ts
  helpers/
  e2e/
    auth.spec.ts
supabase/tests/database/
  transactions_rls.test.sql
```

## Coverage policy

- Mandatory minimum coverage of 90% for lines, statements, functions, and branches; the ideal target is 100% for each metric.
- Configure automatic 90% thresholds for all four metrics. Include testable source files in coverage even when they do not have tests yet; do not measure only files imported by the suite.
- Do not lower thresholds, exclude business logic, or add coverage exclusion comments to artificially reach the required percentage. Limit exclusions to generated files, type declarations, configuration, and other files without relevant executable logic, with documented justification.
- Prioritize behavior, edge cases, errors, authorization, and financial precision. Coverage does not replace real RLS tests or E2E flows. Document coverage limitations for async Server Components and verify them through E2E without claiming unmeasured unit coverage.

## Verification

- Review warnings as well as errors when auditing a directory. Run ESLint with `--max-warnings 0` for the audited scope and inspect TypeScript language-service suggestion/deprecation diagnostics; a passing `tsc` alone does not detect every deprecated function, signature or prop. Check version-matched local documentation and type declarations before replacing APIs.
- Review Tailwind diagnostics too: invalid/unknown utilities, invalid `@apply`, deprecated or noncanonical utilities, conflicting classes and unsupported configuration. Use the installed Tailwind version's diagnostics/IntelliSense or compiler/candidate checks and inspect build/runtime warnings. Tailwind directives such as `@theme` are valid and must not be removed merely because a generic CSS validator does not recognize them.
- Fix relevant diagnostics in the audited scope and its necessary supporting files. Do not silence warnings, add blanket exclusions, lower coverage thresholds, or upgrade unrelated dependencies just to produce a clean report. State which diagnostic checks ran and any remaining limitations; do not claim that ESLint covers every editor, Tailwind, or runtime warning.

- `pnpm test`: single Vitest run; `pnpm test:watch`: watch mode; `pnpm test:coverage`: enforce thresholds and generate HTML/LCOV/JSON reports in `coverage/`. Coverage includes executable app, components, features, lib, proxy, and service worker code, even without tests; it excludes tests and `.d.ts` declarations. The current config also includes runtime exports in generated `.ts` files. Do not change this measurement policy to improve a percentage.
- `pnpm test:e2e`: build and run Playwright against local production on port 3100; `pnpm test:e2e:ui`: interactive UI; `pnpm test:e2e:report`: HTML report. Install Chromium with `pnpm exec playwright install chromium` before the first run. An external server is not reused, to avoid testing a different version of the app.
- Use Node.js 24.15 or later compatible with Vitest 5 and jsdom 31 (validated environment: Node 24). Node type definitions are aligned with version 24.
- `pnpm format` formats the project with Prettier; `pnpm format:check` checks formatting. Prettier reads `.editorconfig`; `.prettierrc.json` supplements single quotes for TS/TSX/MTS (`quote_type` is not interpreted by Prettier) and preserves manual Markdown line wrapping. Do not duplicate indentation rules across configurations. Dependencies, artifacts, the lockfile, generated files, and environment files are omitted through `.prettierignore`.
- Run `pnpm lint`, `pnpm typecheck`, and `pnpm build` for structural changes. `typecheck` regenerates route types before running TypeScript, including moved routes. The build uses `next/font/google` and requires network access to fetch fonts.
- When implementing the backend, test missing/expired sessions, validation, cross-user RLS isolation, and financial operation atomicity.
- Document exactly what was checked: mocked unit tests, browser E2E, local real Auth, local pgTAP/RLS, or remote. Local signup/login and profiles/RLS have been verified; this does not certify remote email delivery, Auth configuration or remote policies. Use `pnpm exec vitest run 'app/'` (or `components/`, `features/`, `lib/`) for directory checks; use trailing `/` to avoid matching similarly named files elsewhere.
- Keep the 90% coverage thresholds and all test policies intact. The owner reached 100% for all four metrics as a personal goal; do not raise thresholds, add exclusions, merge suites or alter the policy to preserve that milestone.
- Keep the root README synchronized when product behavior changes. Check actual routes, schema, and tests before updating feature status.
- Preserve the generated Next.js blocks preceding this context and perform their feedback evaluation at the end of each request.

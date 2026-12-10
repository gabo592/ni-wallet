<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:ni-wallet-project-context -->

## Ni Wallet technical context

- Personal finance web app/PWA. User-facing interface and copy are in Spanish.
- Next.js 16 App Router, React 19, and strict TypeScript. This installation includes changes that require consulting the local Next.js guides before implementation.
- Tailwind CSS 4 and shadcn/ui based on Base UI (`@base-ui/react`); do not assume components use Radix or install another UI library without a concrete need.
- Themes use `next-themes`: system preference by default, with manual light/dark selection. `app/providers.tsx` composes providers; the root layout retains metadata, fonts, PWA registration, and metrics.
- Supabase is the planned backend for data, Auth, Storage, and related services. Hosting is on Vercel; the current domain is `ni-wallet.vercel.app`.
- Package manager: pnpm, using the version declared in `package.json`. Preserve `pnpm-lock.yaml` and existing user changes.

## Architecture and dependencies

Feature-based architecture with lightweight internal layers. Keep directories at the project root; do not migrate to `src/` without a concrete reason.

```text
app/                        Routes, layouts, metadata, loading states, and error boundaries
  (private)/                App routes; the app entry remains at /
  (public)/                 Only auth routes are public for now
  providers.tsx             Shared client providers
features/<module>/          UI and logic for each feature
  components/               Feature-specific components
  server/queries.ts         Server-side reads
  server/actions.ts         Server Actions and mutation coordination
  schemas.ts                Input validation
  types.ts                  Feature-specific types
components/ui/              shadcn primitives without business logic
components/common/          Shared UI, theme providers, and ModeToggle
components/layout/          Navigation and visual structure, when implemented
lib/supabase/               Browser/server clients, configuration, and session refresh
lib/auth/                   Verified identity and requireUser
lib/                        Shared infrastructure and utilities
types/database.ts           Types generated from a real Supabase schema, when available
supabase/                   Migrations, RLS policies, and seed data when implementing the backend
proxy.ts                    Session refresh entry point for explicitly matched routes
```

- `app` composes `features`; `features` uses `lib` and shared components. Infrastructure and shared components must not depend on `app` or `features`. ESLint restricts these imports through aliases; respect the same boundaries with relative paths.
- Create modules and directories when they have an implementation. Planned modules: auth, accounts, transactions, categories, budgets, and reports. Do not create fake CRUD operations, routes, or schemas to fill out the structure.
- Keep routes thin. Do not put Supabase queries or financial logic in shared visual components.
- Avoid circular dependencies, imports of other modules' internal implementations, and barrel files that mix server and client modules. Extract shared logic only when a real need exists.
- Do not add generic repositories, dependency injection containers, or layers that only forward SDK calls.

## Rendering, state, and validation

- Use Server Components for initial data loading and Client Components for interaction. Use `server-only` for data access and private utilities; use `'use server'` in Server Action files.
- Keep filters, search, and pagination state in the URL; keep transient state local to React. Do not add Zustand or TanStack Query until a concrete need justifies them.
- Validate inputs on the server. When adding forms, prefer Zod and add React Hook Form if complexity warrants it. Neither is installed yet.
- With `cacheComponents` enabled, read session/cookies at request time. Add appropriate Suspense/loading boundaries according to local guides; do not use a shared cache for identity or private financial data.
- Return only fields required by the UI. Do not serialize sessions, tokens, or full records unnecessarily.

## Supabase, authentication, and financial data

- Use `@supabase/ssr` and `@supabase/supabase-js`. Separate clients live in `lib/supabase/client.ts` and `server.ts`; create the server client per request, never as a global singleton.
- Public variables: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `.env.example` contains no secrets. Never put secret/service_role keys in public variables, client code, logs, or documentation.
- The app entry at `/` is private and redirects unauthenticated visitors to `/auth/login`. Only `/auth` and its subroutes are public pages for now. Operations using Supabase must fail clearly when variables are missing. Do not replace missing configuration with fake data.
- `proxy.ts` refreshes sessions for app and auth routes. Its matcher excludes Next.js internals, Vercel metrics, image/document assets, metadata and PWA resources. Keep these resources outside auth redirects. Public auth paths must match `/auth` or `/auth/`, never a loose prefix such as `/authentication`.
- Preserve refreshed cookies and cache prevention headers when constructing proxy responses. When returning a redirect or another response, copy the relevant cookies and headers.
- Never authorize based only on `getSession()`. `getCurrentUser()` uses `getUser()` to verify identity; `requireUser()` rejects unauthenticated users. Check identity for every private read/mutation and permissions for the resource; the proxy or a layout does not replace authorization.
- RLS is mandatory for user data, with policies for each allowed operation. Storage requires its own policies. Use the public key with the user's session; do not use privileged keys for routine CRUD operations.
- Version SQL migrations. Generate `types/database.ts` from the real schema and type all clients before implementing business queries. Do not invent backend types.
- Financial operations involving multiple writes must be atomic in Postgres/RPC. Define currency, precision, and an amount representation strategy; do not use uncontrolled floating-point arithmetic for financial calculations.

## SEO, PWA, and current implementation

- Identity and URL configuration live in `lib/site.ts`. Priority: explicit `SITE_URL`, then `VERCEL_PROJECT_PRODUCTION_URL`. Vercel Preview/Development deployments are not indexed. Avoid temporary deployment URLs as canonicals.
- Maintain metadata per public route and include only real public pages in the sitemap. Future private routes require authentication and `noindex`; robots.txt does not protect data.
- The primary manifest is `app/manifest.ts`; keep the compatibility copy `public/docs/manifest.json` synchronized when identity changes.
- The production service worker only caches the offline screen. Do not cache financial responses, sessions, or private APIs. The app does not yet support offline financial management.
- ModeToggle remains on the app entry and login screen. Login UI is implemented but form submission is not connected to Supabase. Callback, dashboard, and the financial schema are not implemented. Both route groups use `noindex`; the sitemap is empty until indexable public product pages exist.

## Test organization and conventions

- Unit and component tests use Vitest and Testing Library, configured in `vitest.config.mts`; E2E flows use Playwright, configured in `playwright.config.ts`. Database/RLS tests will use pgTAP and Supabase CLI when the schema is implemented; there is no schema or SQL suite yet.
- Write all `describe`, `it`, and `test` titles in English, including parameterized cases and Playwright suites. Group related cases with descriptive `describe` blocks (`test.describe` in Playwright). Keep assertions against Spanish user-facing copy in Spanish so they match the actual product.
- Place unit and component tests in a `tests/` directory inside the same directory as the source file. Always use the plural name `tests`, not `test` or `specs`.
- Create each `tests/` directory only when real tests exist. A directory that only groups subdirectories does not need its own `tests/`; if it contains testable source files, their tests belong in its own `tests/`.
- Each test file must preserve the source file's exact base name and extension, inserting `.test` before the extension. Examples: `actions.ts` → `tests/actions.test.ts`; `button.tsx` → `tests/button.test.tsx`.
- Preserve the original extension: a `.tsx` source requires `.test.tsx` tests; a `.ts` source requires `.test.ts` tests. Do not use `actions.test.tsx` to test `actions.ts`. If a test for a `.ts` file needs JSX helpers, extract that JSX into a `.tsx` helper and keep the test in `.ts`.
- Do not combine tests for multiple source files in a single test file. For example, `button.tsx` and `avatar.tsx` require `tests/button.test.tsx` and `tests/avatar.test.tsx`; do not create `components.tests.tsx` or an equivalent aggregate. Shared helpers and fixtures are allowed, but must not become suites grouping different source files.
- Reserve root `tests/` for `setup.ts`, shared helpers/fixtures, and `e2e/`, plus tests for source files located directly at the project root (for example, `proxy.ts` → `tests/proxy.test.ts`). Do not create a global mirror of the project tree for unit or component tests.
- E2E tests live in `tests/e2e/*.spec.ts` and are named after flows, for example `auth.spec.ts`. SQL tests live in `supabase/tests/database/*.test.sql`. These tests cover flows or policies and are not subject to a one-to-one mapping to a TypeScript file.

```text
features/transactions/
  schemas.ts
  tests/
    schemas.test.ts
  components/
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

- `pnpm test`: single Vitest run; `pnpm test:watch`: watch mode; `pnpm test:coverage`: enforce thresholds and generate HTML/LCOV/JSON reports in `coverage/`. Coverage includes executable app, components, features, lib, proxy, and service worker code, even without tests; it excludes tests and type declarations. Tool configuration and generated types are not part of measured application code.
- `pnpm test:e2e`: build and run Playwright against local production on port 3100; `pnpm test:e2e:ui`: interactive UI; `pnpm test:e2e:report`: HTML report. Install Chromium with `pnpm exec playwright install chromium` before the first run. An external server is not reused, to avoid testing a different version of the app.
- Use Node.js 24.15 or later compatible with Vitest 5 and jsdom 31 (validated environment: Node 24). Node type definitions are aligned with version 24.
- `pnpm format` formats the project with Prettier; `pnpm format:check` checks formatting. Prettier reads `.editorconfig`; `.prettierrc.json` supplements single quotes for TS/TSX/MTS (`quote_type` is not interpreted by Prettier) and preserves manual Markdown line wrapping. Do not duplicate indentation rules across configurations. Dependencies, artifacts, the lockfile, generated files, and environment files are omitted through `.prettierignore`.
- Run `pnpm lint`, `pnpm typecheck`, and `pnpm build` for structural changes. `typecheck` regenerates route types before running TypeScript, including moved routes. The build uses `next/font/google` and requires network access to fetch fonts.
- When implementing the backend, test missing/expired sessions, validation, cross-user RLS isolation, and financial operation atomicity.
- Document verification limitations: without a configured Supabase project, remote authentication and RLS policies have not been validated.
- Preserve the generated Next.js blocks preceding this context and perform their feedback evaluation at the end of each request.

<!-- END:ni-wallet-project-context -->

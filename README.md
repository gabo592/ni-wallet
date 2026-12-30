# Ni Wallet

A personal finance web application built with Next.js and React.

## Development

```bash
pnpm install
pnpm dev
```

## Architecture

The project uses feature modules with lightweight internal layers. `app` composes routes, `features` implements functionality, `components` contains shared UI, and `lib` provides infrastructure. `/` is the private app entry in `app/(private)/page.tsx`; only auth routes currently belong to `(public)`. Route groups do not add URL segments. Shared client providers live in `app/providers.tsx`.

See [AGENTS.md](./AGENTS.md) for technical decisions and dependency rules, [features/README.md](./features/README.md) for module development, and [supabase/README.md](./supabase/README.md) for backend conventions. ESLint detects alias imports that reverse dependencies between infrastructure/UI and features/routes.

Follow **UI → custom hook → models / server / utils**. Each `page.tsx` remains a Server Component that composes a feature `*Screen`; hooks handle forms, events, awaited submissions, Sonner, and navigation. Server Actions validate and coordinate mutations. Use shadcn for available UI patterns rather than recreating primitives with Tailwind. See [Auth](./features/auth/README.md), [components](./components/README.md), and [tests](./tests/README.md).

### Connecting Supabase

1. Create `.env.local` and keep it out of Git.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the same Supabase project. They must match the dashboard, migration target, and generated types. Configure them in Vercel before building too. Restart development after changes and rebuild to change public variables embedded in an existing build.
3. Use `lib/supabase/server.ts` on the server and `lib/supabase/client.ts` in the browser. Configuration is validated when creating each client. The `/` entry requires a session and is not a public, backend-free landing page.

`lib/auth/session.ts` verifies identity with `getUser()`; `requireUser()` rejects unauthenticated operations. The proxy refreshes app/auth cookies and redirects unauthenticated visitors to `/auth/login`, excluding static assets, metadata, PWA resources, and Vercel metrics. Helpers and the `(private)` name do not replace resource authorization or RLS.

Login and registration use Server Actions, React Hook Form, Zod, and Sonner with `richColors`. `isSubmitting` covers the action awaited by the hook; general feedback uses toasts with explicit intent. Registration sends `display_name` so the database trigger creates `public.profiles`; it does not perform a second insert. An active session navigates to `/`; otherwise the user receives email-confirmation information.

Real database types live in `lib/supabase/types.ts`. Profiles, triggers, and RLS are versioned and have local pgTAP coverage. Real local signup/login and session persistence were also verified. Private routes share a responsive shadcn sidebar with “Inicio”, “Cuentas”, “Movimientos”, “Categorías” and a user menu linking to `/profile`, theme preferences, and current-session logout. “Mi perfil” supports an optional name and optional photo upload, replacement, and removal. The private `avatars` bucket isolates user folders; the database stores a nullable object path and the server generates temporary signed URLs. JPG/PNG/WebP inputs are limited to 2 MB and normalized before uploading. Saving updates the user menu. Email-confirmation callbacks, password recovery, the financial dashboard, and scheduled operations remain pending. Avatar migrations were applied to the linked project and types regenerated from its schema; synthetic account/file tests ran only locally.

`db:push`, `db:push:dry`, and `db:migrations` explicitly use `--remote`; `db:migrate:local` targets local. Check project placeholders in `db:link` and `db:types` before use. `db:sync` applies remote migrations and generates types; it is not a read-only check. See [Supabase](./supabase/README.md).

## Metadata and SEO

Identity and description are centralized in `lib/site.ts`. The layout defines titles, Open Graph, Twitter cards, browser/Apple icons, Spanish document language, and theme color.

Vercel automatically supplies `VERCEL_PROJECT_PRODUCTION_URL` for canonical URLs, social images, and the sitemap. The current public domain is `https://ni-wallet.vercel.app`. This variable selects a custom production domain when configured, otherwise the project's `vercel.app` domain; temporary deployment URLs are not used. Keep Vercel's system-variable exposure enabled.

To choose an explicit domain, set `SITE_URL` to its complete origin, such as `https://your-domain.com`, **before building**. It takes precedence over Vercel detection. Update or remove it when changing domains, then redeploy.

Vercel Preview/Development deployments emit `noindex` and blocked robots rules, even when the production domain is known. Local development behaves the same without `SITE_URL`. Although the production site may allow crawling, current private/auth route groups retain `noindex` metadata and the sitemap is empty.

The private entry contains a welcome screen, navigation, and a user menu; there is no public landing page. Future public product pages need route metadata/canonical URLs and may be added to the sitemap only when indexable. Profile, account, category and transaction pages require authentication and `noindex`; robots.txt does not restrict data access.

## PWA

`app/manifest.ts` generates `/manifest.webmanifest`, automatically linked by Next.js. It includes 192/512 px icons and a maskable variant derived from the logo with safe padding. `public/docs/manifest.json` retains a compatible manifest copy; update both when changing identity. Browserconfig references the corrected asset paths.

System bars follow the resolved light/dark theme, including manual preferences, through `hooks/use-theme-color.ts`. The manifest uses a white launch fallback. Safe-area padding protects content and mobile sheets from cutouts and gesture navigation; supported browsers resize content for the keyboard. Installed launch screens and system bars remain browser/OS controlled and require verification on real devices.

The service worker registers only in production. `app/pwa-registration.tsx` binds `hooks/use-pwa-registration.ts`, which owns the registration lifecycle and developer diagnostics. It caches only `/offline.html` to explain offline navigation. It does not enable offline financial management or store private pages, API responses, or transactions.

To check installation:

```bash
pnpm build
pnpm start
```

Open localhost or an HTTPS deployment. In DevTools → Application, inspect Manifest, Service Workers, and icons. Reload once so the worker controls the page, enable Offline, and navigate: the offline screen should appear. Restore connectivity to retry. Installation availability depends on the browser; iOS uses Share → Add to Home Screen.

## Verification

Use Node.js 24.15 or later compatible with Vitest 5/jsdom 31; Node 24 is the validated environment. Tests live in an adjacent `tests/` directory and preserve the source basename/extension: `button.tsx` → `tests/button.test.tsx`. Do not group unrelated source files into a single suite. Full conventions live in `AGENTS.md`.

| Command                | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `pnpm test`            | Run unit/component tests once              |
| `pnpm test:watch`      | Run Vitest in watch mode                   |
| `pnpm test:coverage`   | Run tests and enforce 90% minimum coverage |
| `pnpm test:e2e`        | Build and run Chromium E2E tests           |
| `pnpm test:e2e:ui`     | Build and open Playwright's interactive UI |
| `pnpm test:e2e:report` | Open the latest E2E report                 |
| `pnpm format`          | Format the project with Prettier           |
| `pnpm format:check`    | Check formatting without modifying files   |

V8 coverage measures statements, branches, functions, and lines, requiring **90% in every metric**, with a personal goal of 100%. Thresholds and measurement policies have not been changed to reach that goal. Coverage includes executable sources in `app`, `components`, `features`, `hooks`, `lib`, `proxy.ts`, and `public/sw.js`, including untested files. Tests and `.d.ts` declarations are excluded; executable constants in generated `.ts` files remain measured under the current policy. The HTML report is `coverage/index.html`, LCOV is `coverage/lcov.info`, and the summary is `coverage/coverage-summary.json`. Worker tests live in `public/tests/sw.test.js` to preserve source adjacency; `.vercelignore` prevents deploying them as public assets.

Audit source/test correspondence separately from coverage: each executable source needs its own exact-basename/extension suite in an adjacent `tests/` directory. Do not combine sources or invent runtime tests for type-only modules. Suite titles are English; product-copy assertions remain Spanish. See [tests/README.md](./tests/README.md).

Supabase mocks verify coordination, not remote Auth or RLS. Profiles and Storage policies have local pgTAP tests; future financial RPCs require real precision/atomicity checks. Document async Server Component coverage limitations and verify unsupported flows through E2E without claiming unmeasured unit coverage.

Install the browser before the first E2E run:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright starts production at `http://127.0.0.1:3100`; the port must be free and another process is not reused. If teardown stalls, identify and stop only the temporary test server. The suite covers auth errors, navigation, even/odd registration grids, themes, the manifest, and offline navigation without creating remote accounts. Builds download the project's Google fonts. Linux/CI may require `pnpm exec playwright install --with-deps chromium`.

Prettier reads `.editorconfig` for indentation and supported properties. Because Prettier does not interpret `quote_type`, `.prettierrc.json` applies single quotes to TS/TSX/MTS and preserves manual Markdown paragraph wrapping. `.prettierignore` omits dependencies, artifacts, the lockfile, generated files, and environment files.

```bash
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm build
pnpm format:check
```

Directory audits also inspect warnings, deprecated APIs/props, and Tailwind diagnostics as described in [AGENTS.md](./AGENTS.md). Passing ESLint alone does not prove that editor, compiler, CSS, and runtime diagnostics are all clean.

## Financial accounts

Apply `supabase/migrations/20261216000000_create_accounts.sql` to the intended Supabase project before deploying the private `/accounts` page. See [financial accounts](supabase/README.md#financial-accounts) for permissions and amount limits.

## Movements

The private [Movimientos module](features/README.md#movements) supports NIO and USD income and expenses with historical [BCN rates](https://www.bcn.gob.ni/descripcion-del-servicio), manual conversion and actual posted amounts. Apply the accounts, categories and transactions migrations in order before deploying. See [Supabase configuration](supabase/README.md#transactions-and-public-rates) for the optional shared cache and [integration tests](tests/README.md#movement-integration) for local verification.

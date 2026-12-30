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

## Project conventions

- Ni Wallet is a personal finance PWA using Next.js App Router, React 19, strict TypeScript, Tailwind CSS 4, shadcn/ui with Base UI, Supabase and Vercel. Use the pnpm version pinned in package.json. Preserve local changes and keep work focused. Reuse existing components and patterns. Avoid unrelated refactors, redesigns and dependencies.
- Write UI copy and metadata in Spanish. Write project Markdown, comments, developer diagnostics and test titles in English. Keep assertions against Spanish product copy in Spanish.
- Read only the relevant sections of [implementation and verification details](docs/agent-workflows.md) for architecture, forms, auth, security, SEO/PWA or testing. Use [feature documentation](features/README.md) and [database documentation](supabase/README.md) for the current feature and schema.

## Skills

Use the smallest set directly relevant to the task. Read the skill entrypoint, then only the references required for the change. Combine skills only when they cover distinct responsibilities. Installed Next.js guides take precedence for framework behavior.

| Implicit skill                   | Use when                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| next-best-practices              | Changing or reviewing App Router behavior, server/client boundaries or framework APIs                                                   |
| vercel-react-best-practices      | Addressing rendering, fetching or bundle performance                                                                                    |
| supabase-postgres-best-practices | Working on SQL, migrations, RLS, transactional RPCs or database performance                                                             |
| shadcn                           | Selecting, changing or composing shadcn primitives and registry components                                                              |
| ni-wallet-financial-rules        | Changing or testing monetary meaning, balances, transfers, budgets or reporting. Pair with the Postgres skill when persistence changes. |

Invoke these skills explicitly when requested. Use $frontend-design for visual direction, $playwright-cli for exploratory browser workflows, $web-design-guidelines for interface audits and $vercel-composition-patterns for complex reusable React APIs.

## Implementation guardrails

- Keep routes thin and server-rendered. Server Components load initial data, Client Components handle interaction, and hooks coordinate forms and action results. Private reads use server-only modules. Keep dependency flow from app to features to shared components and lib.
- Keep filter/search/pagination state in the URL. Validate forms with shared Zod schemas and validate again in Server Actions. Await mutations, expose pending state and return safe, typed results. Keep required fields and validation accessible.
- Use installed Base UI shadcn components, existing selectors, responsive mobile-first layouts and system/light/dark themes. Preserve Spanish auth feedback through Sonner and inline field errors.
- Verify identity and resource access for every private operation. Use request-scoped typed Supabase clients, the public key with the user session, and RLS for tables and storage. Preserve proxy refresh cookies and cache headers. Keep private data out of shared caches and client payloads. Generate database types from the actual schema.
- Preserve the implemented financial rules and historical monetary values. Use currency-aware exact arithmetic and atomic Postgres writes for multi-step operations. Check affected daily closings for movement changes. Verify ownership and concurrency at the database boundary.
- Keep app routes private except /auth and its subroutes. Preserve the existing noindex, canonical URL and offline-cache behavior.

## Verification

- Run checks relevant to the change. For structural app changes, run pnpm lint, pnpm typecheck and pnpm build. Review relevant warning, deprecation and Tailwind diagnostics. Document which checks actually ran.
- Keep one same-basename and same-extension Vitest suite per testable source in its local tests/ directory. Keep E2E in tests/e2e and pgTAP in supabase/tests/database. Preserve the 90% floors for lines, statements, functions and branches and the existing coverage scope.
- Use mocks for unit boundary tests and local Supabase for actual Auth, RLS and atomicity checks. Never run signup/login fixtures against production.

<!-- END:ni-wallet-project-context -->

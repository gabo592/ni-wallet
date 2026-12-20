# Test conventions

[AGENTS.md](../AGENTS.md) defines policy. This guide explains its application without changing thresholds/exclusions.

## Source/test correspondence

Every executable source has its own test in an adjacent `tests/` directory. Preserve the exact basename and extension:

| Source                            | Test                                         |
| --------------------------------- | -------------------------------------------- |
| `features/auth/server/actions.ts` | `features/auth/server/tests/actions.test.ts` |
| `features/auth/ui/login-form.tsx` | `features/auth/ui/tests/login-form.test.tsx` |
| `components/ui/input.tsx`         | `components/ui/tests/input.test.tsx`         |
| `proxy.ts`                        | `tests/proxy.test.ts`                        |

Do not use `test/`, `specs/`, a global source-tree mirror, or one suite grouping unrelated sources. A `.ts` source requires `.test.ts`; extract JSX helpers into `.tsx` when necessary.

Type-only modules do not need empty runtime tests. Executable constants in generated files can be tested. CSS, icons, and documentation do not need artificial unit suites.

Root `tests/` is reserved for setup, shared fixtures/helpers, E2E, and tests of root-level sources. Create directories only when real tests exist.

Indirect coverage does not replace correspondence. During a directory audit:

1. Inventory sources and distinguish executable code from types/assets.
2. Check each suite's local path, basename, and extension.
3. Identify orphan/misnamed suites and suites aggregating sources.
4. Add missing behavior tests.
5. Run the directory suite and review global coverage.

## What to verify

Write all `describe`, `it`, and `test` titles in English; preserve Spanish product-copy assertions. Group related cases with `describe` or `test.describe`.

Prioritize observable behavior/boundaries: accessibility, events, blur/submit validation, dependent fields, loading/disabled state, errors, authorization, concurrency, navigation, and financial precision. Use ids/data-test-id for app-owned elements and accessible roles/names to verify semantics. Sonner emits `data-testid` from its `testId` option.

Mock external boundaries such as Auth, network, and Server Actions. Keep the tested source real. Route-composition tests may mock feature screens when those screens have their own suites. Do not confuse mocks with real cookie, SMTP, Auth, or RLS verification.

## Commands

```sh
pnpm test
pnpm test:coverage
pnpm exec vitest run 'app/'
pnpm exec vitest run 'components/'
pnpm exec vitest run 'features/'
pnpm exec vitest run 'lib/'
```

The trailing slash avoids matching similarly named files outside the directory. Automatic thresholds remain **90%** for statements, branches, functions, and lines. The achieved **100%** milestone is a personal goal, not a policy change. Never alter thresholds, exclusions, or coverage comments to preserve a percentage. Review `coverage/index.html` and `coverage/coverage-summary.json`.

`pnpm lint`, `pnpm typecheck`, and formatting checks must also pass when adding tests. Follow AGENTS.md's warning/deprecation/Tailwind review requirements. Tests do not replace visual inspection.

## Browser and database

Playwright suites live in `tests/e2e/*.spec.ts`. `pnpm test:e2e` builds and starts its own server on port 3100 rather than reusing another process. Install Chromium with `pnpm exec playwright install chromium`. If the port is occupied, identify its owner before stopping anything; never terminate unrelated servers or test stale builds. Stop temporary processes afterward.

Default Auth E2E tests do not create remote accounts. Real integration checks must use local Supabase, a build with local URL/key values, and synthetic accounts. Delete fixtures and stop temporary services while preserving data afterward. Never print secrets or complete Auth responses.

pgTAP suites live in `supabase/tests/database/*.test.sql`, cover policies, and are exempt from TypeScript's one-to-one correspondence. Run `supabase test db` with the local stack active. Verify cross-user isolation, column permissions, triggers, cascading deletion, and Storage policies. Future financial operations require atomicity/precision tests.

Document async Server Component limitations and use E2E for flows not measured by Vitest. Report mocked tests, local integration, and remote checks separately.

## Category integration

The regular suite checks the private redirect. To include the authenticated flow, start local Supabase, apply migrations and run `pnpm test:e2e` with both public variables from the local stack (API at `http://127.0.0.1:54321`), `LOCAL_CATEGORIES_E2E=1` and the local admin key in the process-only `LOCAL_SUPABASE_TEST_KEY` variable. Never use hosted credentials. The admin client creates and removes a synthetic fixture. Chromium signs in through the UI and checks both themes and sizes, creation, editing, archiving, restoration and persistence. Tracing is disabled for this fixture.

## Movement integration

Use the category integration setup with `LOCAL_MOVEMENTS_E2E=1` to run the authenticated movements test. Both suites may run together. Build against local public variables before starting Chromium. Set `VERIFY_BCN=1` to require the historical reference for January 15, 2025 from the cache or live SOAP service. The default authenticated flow can finish with a manual debit if the service is offline. The test checks two concurrent RPC debits, converted postings, filters, editing, soft deletion, account reconciliation and both themes. The fixture is deleted in a finally block. Unit tests mock provider boundaries. pgTAP checks cross-user isolation, permissions, exact conversion, backdating, pagination and rollback in local Postgres.

# Feature development

[AGENTS.md](../AGENTS.md) defines the project rules. [Auth](./auth/README.md) is the implemented reference for forms, Server Actions, and feedback.

## Structure and dependencies

```text
app/(private)/<route>/page.tsx  → composes a Screen
features/<module>/
  ui/
    <module>-screen.tsx
    <module>-form.tsx
    tests/
      <module>-screen.test.tsx
      <module>-form.test.tsx
  hooks/
    use-<module>-form.ts
    tests/
      use-<module>-form.test.ts
  models/
    schemas.ts
    types.ts
    tests/
      schemas.test.ts
  server/
    actions.ts
    queries.ts                 # only when reads exist
    tests/
      actions.test.ts
      queries.test.ts
```

Create files only when they have a real implementation. Directory/file names use kebab-case; screen components are named `*Screen`.

Follow **UI → custom hook → models / server / utils**:

- `page.tsx` remains a Server Component and only composes its feature screen.
- Screens may be Server or Client Components as needed. UI composes shadcn and binds hook properties/handlers; it does not coordinate requests.
- Hooks own React Hook Form, events, password visibility, interactive validation, awaited submission, Sonner, and navigation.
- `models/schemas.ts` defines shared Zod validation; `models/types.ts` contains form types and discriminated action results.
- `server/actions.ts` starts with `'use server'`, validates inputs, and coordinates mutations through a per-request Supabase client. Private reads use `server-only` and verify identity/permissions.
- `app` consumes `features`; features consume `lib` and shared components. Infrastructure/shared UI must not import features or routes. Respect these boundaries with relative imports too.

Do not create hooks that only return constants, generic repositories, forwarding-only layers, or barrels mixing server/client modules.

## Forms and state

Use Zod, React Hook Form, and the installed resolver. Server Actions validate again: client validation is not authorization or a trust boundary. Use `flattenError(error)` for field errors; avoid deprecated APIs.

The hook's handler must be `async` and `await` the action. Expose `formState.isSubmitting` as `pending`, disable submit, and guard concurrent calls. Do not add React Query or a second loading state for a simple mutation. Introduce additional tools only for a concrete need.

Login, registration, and profile hooks expose `onFormSubmit` through `hooks/use-guarded-submit.ts`. This guard runs before React Hook Form starts handling an event, so repeated submissions cannot reset `isSubmitting` while the first action is pending. It prevents the native submit event even when ignoring a duplicate and releases the guard after success or failure. RHF remains the only source of pending UI state.

Actions return discriminated unions with statuses, safe messages, and optional field errors. Hooks apply field errors with `setError`, handle transport failures, and choose toast/navigation behavior. Prefer `switch` for variants/provider codes; simple guards may remain `if` statements.

Mark required fields with `*`, explain the marker, and set `aria-required`. Validate on blur/submit without initial errors. Optional empty inputs must remain valid. Registration email validates exclusively on blur/submit, including after an error. Revalidate dependent confirmation when the password changes as needed.

## UI, feedback, and verification

Follow [component practices](../components/README.md): installed shadcn primitives, stable identifiers, themes, and responsive layouts. General results use Sonner with explicit intent; field errors stay next to their input. Do not duplicate feedback in `submissionMessage`.

Every executable source needs its own adjacent suite. Follow [test conventions](../tests/README.md), audit correspondence separately from coverage, and preserve current thresholds. For new modules, cover schema boundaries, permissions, failures, loading, interaction, and results before declaring completion.

Auth, profile, accounts, categories, transactions and credit cards are implemented. Reports remain pending; do not add fictional operations to fill the structure.

`features/home/ui/home-screen.tsx` presents the welcome screen without fabricated financial metrics. The private layout composes `features/auth/ui/private-shell.tsx`, which verifies identity behind Suspense and shares `components/layout/app-shell.tsx` across “Inicio”, “Cuentas”, “Movimientos”, “Categorías” and “Mi perfil”. Layouts are mobile first; the sidebar contains “Inicio”, “Cuentas” and “Categorías”. [Profile](./profile/README.md) implements `/profile` for an optional name/photo, separately from credentials/preferences. Avatars use private Storage with RLS and temporary signed URLs.

Shell/Profile tests resolve async Server Component children directly before rendering: jsdom does not reproduce Next.js streaming. Query/action unit tests mock Supabase and do not certify remote Auth or real token invalidation. Report browser, local Auth, and RLS verification separately.

A local production server does not provide Vercel's Analytics and Speed Insights script endpoints. Console checks may report 404s for those two platform resources; record them separately from feature diagnostics and verify metrics on Vercel. Do not suppress console checks or remove metrics to obtain a clean local report.

## Financial accounts

The private `/accounts` route streams the account list with the profile currency as the default for new accounts. A sheet handles creation, editing, archiving and restoration. Hiding amounts masks the current view only. Archived accounts remain visible in their own section and do not contribute to active totals. The opening balance plus posted income less expenses gives the current balance. Opening funds never count as income.

The server checks identity on each read and write. Data is fetched in stable pages so the API row limit cannot silently truncate totals. The client generates one UUID per new account draft and reuses it for retries. See [database rules](../supabase/README.md#financial-accounts).

## Categories

The private `/categories` route groups active categories by expense and income. Each user can create categories, edit names, icons and colors, and archive or restore any entry, including defaults. Type and identity remain fixed. Archived entries keep their names and appear in a separate section. Category changes have no balance effects.

## Movements

`/transactions` loads a monthly history by profile timezone. The filter drawer opens on the right on larger screens and from the bottom with a swipe handle on mobile. Its applied filters stay in the URL and support exact date, account, category, description or name search and 25-row pages. Tabs select all movements, income or expenses. URLs omit empty filters, the default month, the month implied by a specific date, and the first page. The new movement split button groups the primary account movement action with credit card purchase and payment actions. Totals cover the whole selection per account currency. Dates are calendar days. The account screen reads the same ledger through the invoker view. Archived accounts keep history and must be restored to edit entries. An archived category may stay on its existing movement.

New entries require an active account and compatible category. Edit within the original account denomination only. A financial change requires confirmation. Deletion is logical. Changing descriptions or categories preserves both amounts and the historical rate. Each draft reuses its UUID, and the revision rejects stale edits and deletions.

Record both positive amounts in integer cents, with at most twelve whole digits and two fractional digits. Quote NIO per USD. Multiply USD or divide NIO using exact arithmetic and round half up to cents once. When users specify actual postings, derive the effective rate and keep both amounts. Never use an effective rate to reconstruct a posting. Same-currency entries need no lookup.

Only the calendar date goes to the [BCN SOAP service](https://www.bcn.gob.ni/descripcion-del-servicio). Its chain may omit an intermediate. The Node request supplies [DigiCert Global G2 TLS RSA SHA256 2020 CA1](https://cacerts.digicert.com/DigiCertGlobalG2TLSRSASHA2562020CA1.crt.pem) alongside built-in roots for that host only. Review the intermediate before September 2030 or if the issuer changes. TLS verification remains enabled. Unavailable quotes allow manual entry.

## Credit cards

The private `/cards` workspace supports a shared credit limit and separate NIO and USD debts. Card registration requires a user-chosen display name and payment network. The optional last four digits are stored as text to preserve leading zeros. Credit card purchases and payments are recorded from Movimientos. Card purchases count as expenses. Card payments and historical transfers are excluded from expense totals. New transfers are disabled. Debit cards use their linked bank account in Cuentas. Each card links to a paginated purchase history with week-to-date, month-to-date and inclusive custom date filters. A separate statement-cycle view shows purchases and payments grouped by the configured cutoff day. Each cycle excludes its opening cutoff and includes its closing cutoff. These cycles are estimates based on the current configured day.

Cards can be edited in place. Optional date fields set independent monthly cutoff and payment days. The next occurrence is calculated in the profile timezone, including today. Short months use their final day without changing the configured day. Deleted cards can be restored. Their historical operations remain visible. The reported current balance includes usage since the last cutoff and any debt still pending from that cutoff. The previous cutoff debt is recorded separately per currency. Both are manual references and the previous debt is already included in the current balance. Ledger debt, available credit and expenses continue to use posted operations.

## Monthly budgets

The private `/budgets` route lists one spending limit per calendar month, expense category and posted currency. The default month follows the profile timezone. Users can select a month in the URL, create and remove limits and edit existing amounts, including budgets for archived categories. Account expenses and credit card purchases count in their posted currency. Income, payments, transfers and deleted expenses are excluded.

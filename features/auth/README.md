# Auth implementation reference

Auth implements login, registration, and current-session logout with shadcn UI, React Hook Form, Server Actions, and Supabase; login/registration share Zod validation. Email-confirmation callbacks, password recovery, and the financial dashboard remain pending. Display-name editing belongs to [Profile](../profile/README.md).

`server/actions.ts` groups `login`, `register`, and `logout` under `'use server'`; tests live in `server/tests/actions.test.ts`. `server/queries.ts` stays separate for reads protected by `server-only`.

The header user menu displays name/email, links “Mi perfil” to `/profile`, offers light/dark/system themes, and closes the current session (`scope: 'local'`). Its hook awaits logout, guards concurrent calls, and handles toasts/errors before replacing navigation and refreshing. `server/queries.ts` verifies identity and selects only `profiles.display_name`/`avatar_path` from the user's row. It returns name, email, initial, and a signed private-object URL when available, without Auth sessions/tokens. Auth metadata images are not used. Without a photo or when signing fails, the name initial falls back to email. `ui/private-shell.tsx` reads identity behind Suspense and composes the shared private layout.

## Routes and flow

`/` is the private entry in `app/(private)/page.tsx`, not a landing page. Current public pages are `/auth/login` and `/auth/register` inside `(public)`. Both groups use `noindex`; the sitemap remains empty. Route groups organize files without changing URLs or authorizing operations.

```text
page.tsx → LoginScreen / RegisterScreen
         → LoginForm / RegisterForm
         → useLoginForm / useRegisterForm
         → server/actions.ts
         → Supabase SSR client → Auth → profile trigger
```

Hooks coordinate forms and `await` actions; UI remains presentational. `isSubmitting` controls loading/disabled buttons, with a guard against simultaneous requests. Successful results clear password fields and hide their contents.

## Login

`login` validates input and calls `signInWithPassword`. It returns only status or safe errors. The hook shows `toast.success`, navigates with `router.replace('/')`, and refreshes. Invalid credentials share one message so unknown accounts cannot be distinguished from incorrect passwords. Unconfirmed email and rate limits have dedicated messages.

Login stays one column and uses shadcn Card, Field, InputGroup, Input, Button, and Separator. It has no `submissionMessage` or inline outcome block.

Both required login fields have visible asterisks and `aria-required`, with a visible explanation. Login validates on blur/submit without initial errors. Login and registration actions use an explicitly horizontal Field; registration actions remain outside the responsive field grid. LoginScreen stays server-rendered and composes interactive client children.

## Registration

Fields are display name, email, password, and confirmation. All are required in registration; the database name remains optional to support other providers or incomplete metadata.

- Display name: trimmed, 1–80 characters.
- Email: valid format, validated on blur/submit rather than typing.
- Password: at least eight characters, without trimming/transformation.
- Confirmation: required, matching, and revalidated when a changed password affects an already-touched confirmation.
- Required errors appear after blur/submit, never initially.
- The four-field grid has one mobile column and two at `lg`. An odd final field spans both columns. Submit/navigation remain outside the grid.

`register` validates again and sends `email`, `password`, and `options.data.display_name` to `auth.signUp`. It never sends confirmation passwords or manually inserts into `profiles`: the database trigger creates the profile atomically.

Results:

| Result                                | Feedback and navigation                                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No session                            | `toast.info` asks the user to check email and stays on registration. It does not guarantee a new account or delivered message because Auth can obscure existing accounts. |
| Active session                        | `toast.success`, navigation to `/`, and refresh.                                                                                                                          |
| Validation/provider/transport failure | `toast.error`; field errors use React Hook Form when provided.                                                                                                            |

Actions do not return sessions, tokens, or full records. The per-request SSR client handles cookies. Every future private operation must verify identity/permissions independently of the proxy.

With Cache Components and Partial Prefetching, the server client awaits `io()` before initializing Supabase: `cookies()` can resolve during runtime prerendering, while Auth reads the clock to check expiry. The explicit boundary excludes that work from prerendering. Identity-reading screens retain Suspense and never use a shared session cache.

## Configuration diagnostics

Ensure URL/publishable key belong to the same project and match the dashboard, migrations, and generated types. Changing only the URL is insufficient. Restart development after environment changes and rebuild public variables embedded in an existing build. Never copy privileged keys into public variables.

Email confirmation and SMTP belong to Supabase configuration. If email is missing, inspect the real Auth outcome and delivery configuration; an informational toast does not prove delivery. The confirmation callback remains pending, so do not describe that complete flow as implemented.

## Tests

Each hook, schema, action, form, screen, and page has its own suite. `models/types.ts` is type-only and does not need artificial runtime tests.

Tests cover server/client validation, email blur, dependent confirmation, visibility, pending state, errors, concurrent-submit guards, password cleanup, toast intent, and navigation. Action tests mock Auth; UI/hook tests mock the Server Action boundary. Never mock the source being measured.

Playwright checks navigation, form errors, themes, widths, and even/odd grids. The default suite never submits valid credentials against a remote project. Real checks use local Supabase, synthetic accounts deleted afterward, an explicitly local build, and temporary servers/containers stopped afterward.

Real login/registration, session persistence, and trigger-created names were verified locally. These checks do not certify SMTP or remote configuration/policies. See [tests](../../tests/README.md) and [Supabase](../../supabase/README.md).

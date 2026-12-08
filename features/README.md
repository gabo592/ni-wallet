# Product modules

Create each module when implementing its functionality: `auth`, `accounts`, `transactions`, `categories`, `budgets`, and `reports` are the planned boundaries, not features that have already been implemented.

```text
features/transactions/
  components/       # Feature-specific UI; Server Components by default
  server/
    queries.ts      # Reads; import 'server-only'
    actions.ts      # Mutations; 'use server', validate and authorize
  schemas.ts        # Shareable validation without server dependencies
  types.ts          # Module types; do not duplicate the generated schema
```

`app` imports modules; modules may import `lib` and shared components. `lib` and shared components must not import modules. Avoid importing other modules' internal implementations and barrel files that mix client/server code.

A Server Action validates inputs, calls `requireUser()`, and performs an operation using the user's Supabase client. Private reads must also verify the user. Select only the necessary fields before passing data to Client Components. Reuse business functions when there is real logic; do not create generic repositories or classes that only forward SDK calls.

Session infrastructure already lives in `lib/auth` and `lib/supabase`. Future sign-in forms and flows belong in `features/auth`. Login, callback, and dashboard are not implemented yet.

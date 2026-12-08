# Shared types

This directory will contain `database.ts`, generated with Supabase CLI once the real schema exists. No empty or fictional schema is included: until then, clients are only used for authentication infrastructure.

When adding data, generate the types and use `createServerClient<Database>` and `createBrowserClient<Database>`, including the proxy client. Module-specific types belong in `features/<module>/types.ts`.

# Shared types

Real database types are generated in [lib/supabase/types.ts](../lib/supabase/types.ts) through `pnpm db:types`. Set the correct project identifier before running the command; never invent or hand-edit generated database types.

Browser/server/proxy clients use `Database` to type Supabase. Keep the URL, publishable key, migration target, and type-generation source aligned.

Feature types belong in `features/<module>/models/types.ts`; shared client/server validation belongs in `models/schemas.ts`. Reserve this directory for genuine cross-module types. Do not duplicate Auth or profile types here.

A type-only module does not need an artificial runtime test. A module that also exports executable constants needs its corresponding suite. See [test conventions](../tests/README.md).

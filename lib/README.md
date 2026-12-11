# Shared infrastructure

`lib/` contains infrastructure and utilities shared by routes and features. It must not import routes, feature internals, or business UI. Keep infrastructure independent of the feature using it; ESLint enforces the dependency boundary. Every executable module has its own adjacent `tests/<basename>.test.ts` suite.

## Identity and Supabase

- `supabase/config.ts` reads the two explicitly referenced public environment variables and fails clearly when either is missing. The URL/key must belong to the intended project. Diagnostic messages must not include keys or sessions.
- `supabase/client.ts` creates the browser SDK client. `supabase/server.ts` creates a server client per request, awaiting `io()` before Auth initialization and then reading request cookies. Read-only Server Component cookie writes are left to the proxy. These server-only utilities must never become shared session caches.
- `supabase/proxy.ts` refreshes the session, updates request cookies for downstream rendering, and preserves response cookies with their options. It accumulates SDK-provided headers across cookie writes: the installed SSR SDK supplies cache-prevention headers only on the first write. Redirects retain cookies and those headers too. Auth routes match `/auth` or `/auth/`, never a loose prefix.
- `auth/session.ts` verifies identity through `getUser()`. Missing/invalid sessions return null; service failures propagate. `auth/require-user.ts` rejects missing identity. The proxy does not replace these checks or resource authorization/RLS.
- `supabase/avatars.ts` signs only an owned relative object path with a canonical UUID filename and `.webp` extension, matching the profile column constraint. Signing is temporary and failures return null for the UI's initial fallback. The caller must obtain the owner ID from verified identity; the helper does not authenticate a caller by itself.
- `supabase/types.ts` is generated from the real schema and must not be edited by hand. Its runtime `Constants` export retains its own test under the current measurement policy.

## Other utilities

`site.ts` centralizes Spanish product identity and metadata. Explicit `SITE_URL` takes precedence over the production Vercel domain. Configured URLs must use HTTP or HTTPS; path/query details are reduced to the origin. Preview/Development deployments remain non-indexable. `utils.ts` re-exports the installed `cn` class-merging implementation rather than introducing another styling dependency.

## Verification

Unit tests mock SDK and request boundaries. They cover verified identity, service failures, configuration, cookie propagation, repeated writes, redirects, private signing, URL resolution, and runtime constants. These mocks do not verify live token refresh, remote Auth, Storage policies, or RLS. Keep browser E2E, local integration, and remote checks distinct. See [AGENTS.md](../AGENTS.md) and [Supabase conventions](../supabase/README.md).

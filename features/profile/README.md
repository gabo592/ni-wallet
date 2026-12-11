# Profile

`/profile` opens from the avatar menu and preserves private navigation and `noindex`. Name/photo are optional. Names allow up to 80 characters without surrounding whitespace; an empty name is stored as NULL and the menu falls back to email. Users start without photos and may upload, replace, or remove one later. Credentials, access, and preferences are managed separately.

The screen first presents persisted information: an identity card with avatar/name/email and read-only name, email, registration date, and email-confirmation details. Identity metadata comes from verified Auth data, not editable inputs or arbitrary metadata. The “Actualizar perfil” block comes last. Desktop uses a side identity column; mobile stacks cards in the same order. Separate first/last names and phone numbers are not invented.

`hooks/use-profile-overview.ts` prepares display values, initials, UTC dates, confirmation status, icons, and detail items. `ui/profile-overview.tsx` is a presentational Client Component consuming that hook, with the editor passed as children. Transformation/fallback tests live in `hooks/tests/use-profile-overview.test.ts`; component tests cover composition, semantics, and summary/editor order.

The route error boundary delegates presentation to `ui/profile-error-screen.tsx`. It binds Next.js's `retry` callback to re-fetch and re-render the failed segment; private error details are not displayed. The route and feature screen retain separate test suites.

## Form

Composition follows [shadcn Field](https://ui.shadcn.com/docs/components/base/field): FieldGroup contains FieldSet sections with FieldLegend; each Controller renders a Field with its label, control, description, and error. Another responsive Field groups save/discard actions. Mobile actions occupy the available width.

The form hook manages React Hook Form, file selection, local previews, and object-URL revocation when replacing, discarding, saving, or unmounting. Files upload only on save; choosing “Quitar foto” does not delete anything before submission. The flow awaits the action, disables controls using isSubmitting, and guards concurrent requests. Errors preserve draft changes. Sonner reports general outcomes/warnings; FieldError displays field errors. Saving resets the baseline to persisted values and revalidates the layout to refresh the menu.

## Private images

- Input: JPG, PNG, or WebP up to 2 MB, validated with Zod on both client/server. The action receives the file as FormData and never accepts an arbitrary object path from the client.
- The action also checks the upload container at runtime and returns safe feedback for malformed arguments before accessing Storage or the database.
- Processing: Sharp decodes, limits input to 16 million pixels, strips metadata, and produces square WebP up to 512×512.
- Persistence: private avatars bucket, verified-user folder, server-generated UUID filename. profiles.avatar_path stores only a nullable relative object path. Auth metadata images are not used.
- Reading: lib/supabase/avatars.ts signs only an owned path for one hour. The temporary URL is generated during each server read and never persisted or logged. Initials are the fallback without a photo or when signing fails.
- Replacement: upload a new object, conditionally update the row against the previous reference, then remove the old object. Failed writes trigger attempted deletion of the new upload. Compensation is required because Storage/Postgres do not share a transaction; post-save cleanup failures produce warnings.

Migrations, policies, and limits are documented in [Supabase](../../supabase/README.md). The action updates only display_name/avatar_path; its identity comes from getUser(). Queries remain on the server and return the editable name, avatar reference/URL, initial, email, confirmation state, and registration date. The form receives only editable/avatar data; the summary receives the minimal read-only inputs needed by its hook. Full users and sessions are never serialized.

## Verification

Every executable source has its own test. Unit suites mock SDK/action boundaries while keeping validation/coordination real, covering errors, pending state, concurrency, compensation, normalization, and preview cleanup. Async Server Component children are resolved directly in their tests; this does not reproduce real Next.js streaming.

Verified against a build explicitly targeting local Supabase with synthetic accounts and real Storage: no initial photo, upload/signing, public/anonymous/cross-user isolation, WebP normalization, updated menu avatar, reload persistence, replacement cleanup, deletion on save, and preservation of the saved photo after a corrupt image. Responsive review passed at 390/1440 px in light/dark themes without horizontal overflow. All 57 pgTAP checks passed. Migrations were also applied to the linked remote project, but fixture accounts/files were created only locally and cleaned up afterward.

The read-only-summary redesign was reviewed with/without a photo at 390/1440/2560 px in both themes. Summary/editor avatars retain 112/80 px respectively; an 80-character name and long email fit at 320 px. Real local saves update the identity summary, details, and photo; synthetic accounts/files were removed afterward.

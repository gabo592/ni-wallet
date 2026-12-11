# Shared hooks

Keep reusable client infrastructure here. Feature forms, navigation, toasts, and business coordination belong in the owning feature or component's local hooks. Shared hooks must not import routes or feature internals; ESLint enforces the same dependency boundary as shared components and infrastructure.

- `use-mobile.ts` subscribes to the mobile media query with `useSyncExternalStore`. The server snapshot is always false and does not access browser APIs. React hydrates that snapshot before adopting the client viewport; subscriptions are removed on unmount. The file is consumed from client components and does not require a separate client entry directive.
- `use-pwa-registration.ts` registers `/sw.js` only in production when service workers are supported. Re-renders do not register again within the same mount. Rejections produce an English developer diagnostic. The worker's private-data/cache policy belongs to `public/sw.js`, not this hook.
- `use-guarded-submit.ts` prevents native form submission, ignores duplicate events while the awaited handler is running, and releases its per-instance guard even when the handler throws. It does not add UI loading state, replace React Hook Form's `isSubmitting`, cancel mutations on unmount, or handle feature feedback.

Each source has a matching `tests/<basename>.test.ts` suite. Tests cover subscriptions/cleanup, server rendering and hydration, production-only registration and failures, and concurrent submission/recovery. Browser/provider behavior is mocked at its boundary; these tests do not replace browser E2E checks. Preserve globals between cases, and keep JSX out of `.ts` tests by using React's `createElement` when needed.

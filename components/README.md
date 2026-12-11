# Shared components

`components/ui/` contains shadcn primitives built on Base UI. `components/common/` contains app-wide composition such as the logo, container, and theme provider. Neither depends on `app` or `features`.

Use installed shadcn components for available patterns: Card for cards, Field/FieldLabel/FieldError for fields, InputGroup for inputs with actions, and Button, Separator, and Toaster for their respective purposes. Do not recreate these primitives with divs/Tailwind. When missing, consult the [official catalog](https://ui.shadcn.com/docs/components) and install from the registry or request installation. App-specific layout composition may use Tailwind.

Preserve Base UI; do not assume Radix APIs or add a UI library for convenience. Primitives must not contain business validation, Supabase calls, feature navigation, or mutation coordination.

Form Controllers belong inside FieldGroup, each rendering a Field. Use FieldSet/FieldLegend for semantic sections and FieldSeparator between sections. Group actions in a Field with `orientation="horizontal"` or `orientation="responsive"` to preserve mobile-first layouts. See `features/profile/ui/profile-form.tsx`, whose photo/personal-information sections and mobile actions follow this pattern.

Sidebar options live in `components/layout/sidebar-items.ts`: each item has a stable selector `id`, `icon`, `text`, and `href`. Add implemented modules to this list without modifying `app-sidebar.tsx`; UI generates links, tooltips, and active-route indicators. The header reuses AppLogo at 24 px, centered in a 32 px slot with symmetrical collapsed margins.

`components/layout/app-shell.tsx` composes navigation, header, and private content. It accepts the user menu as a React slot and imports neither Auth nor data-access code. “Mi perfil” remains in the user menu rather than becoming a sidebar module.

App-owned event coordination lives in local hooks: `common/hooks/use-mode-toggle.ts` selects themes and `layout/hooks/use-app-sidebar.ts` determines active links and closes mobile navigation. Both have adjacent `.test.ts` suites. Keep the installed shadcn primitives' internal rendering and interaction machinery in `ui/`; do not split library internals into forwarding-only layers.

On mobile, Sidebar forwards DOM attributes and custom classes to SheetContent, not the non-rendering Sheet root. The app supplies its labeled close control. InputGroup addons focus their associated input or textarea without stealing focus from addon buttons.

## Identifiers and accessibility

Add stable, descriptive `id` and `data-test-id` attributes to app-owned UI; preserve existing selectors. `data-testid` is separate and is used by Testing Library fixtures and Sonner's `testId`. Target the attribute actually emitted by each component.

Connect labels/inputs with `htmlFor` and errors through `aria-describedby`; use `aria-invalid` and `aria-required` where appropriate. Visibility buttons use `type="button"`, accessible names, `aria-pressed`, and `aria-controls`, and must not submit the form. Decorative icons do not replace labels.

## Feedback and themes

The shadcn Toaster lives in the root layout, inside Providers, with `richColors` and theme support. Use `toast.success/info/error/warning` according to the result, with stable identifiers to prevent duplicate feedback. Do not toast on each keystroke/blur. Auth outcomes are toast-only; inline validation uses FieldError.

Review light/dark themes on mobile/desktop. Registration uses one mobile column, two at `lg`, and full-width odd final fields; actions remain outside the grid. Login stays one column.

## Tests

Every executable component needs its own `tests/<name>.test.tsx`, even when covered indirectly through forms. Verify composition, props, accessibility, and interaction according to responsibility. Do not aggregate unrelated sources or mock the component under test.

See [test conventions](../tests/README.md) and [AGENTS.md](../AGENTS.md).

Directory audits check ESLint with zero warnings, TypeScript language-service suggestions/deprecations, and the installed Tailwind compiler's utility/canonicalization results. Inspect class combinations and responsive behavior too; compiler checks do not replace browser review or guarantee every editor-specific diagnostic. Shared-component dependency restrictions also cover `layout/`.

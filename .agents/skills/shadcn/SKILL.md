---
name: shadcn
description: Select, install, update or compose shadcn/ui primitives and registries. Check Base UI API, styling and form composition when working on these components.
user-invocable: false
allowed-tools: Bash(npx shadcn@latest *), Bash(pnpm dlx shadcn@latest *), Bash(bunx --bun shadcn@latest *)
---

# shadcn/ui

Read the project UI conventions in the root AGENTS.md. Inspect components.json and the installed primitive before changing a component. Ni Wallet uses Base UI. Prefer the installed pnpm CLI and check the registry only when adding or updating a primitive.

- For API differences or composition, read [Base UI vs Radix](rules/base-vs-radix.md) and [composition](rules/composition.md).
- For control layout and validation, read [forms](rules/forms.md). For variants, Tailwind and icons, see [styling](rules/styling.md), [customization](customization.md) or [icons](rules/icons.md) as needed.
- For installing, updating or debugging registry items, see [CLI](cli.md), [registry](registry.md) or [MCP](mcp.md).
- For design-system work, chat or UI SDK, use the matching section of the [upstream workflow](workflow.md). Its latest-CLI examples are version-dependent. Follow the installed CLI and project package manager for this repo.

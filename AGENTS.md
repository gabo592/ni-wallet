<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:ni-wallet-project-context -->

## Project context

Ni Wallet is a personal finance PWA built with Next.js App Router, React 19, TypeScript, Tailwind CSS 4, shadcn/ui with Base UI, Supabase and Vercel. The [root README](README.md) describes the available modules, financial rules and local setup.

## Engineering workflow

Read [ni-wallet-engineering](.agents/skills/ni-wallet-engineering/SKILL.md) at the start of every repository task, including reviews and documentation changes. It governs all code work in this repository, from planning and implementation through review and verification. Use relevant supporting skills within its architecture, conventions, and verification requirements. If supporting guidance conflicts with those standards, follow `ni-wallet-engineering`. Consult the installed Next.js guides for behavior specific to the project's version.

## Supporting skills

| Skill                                                                              | When to use it                                                                                                                                |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [frontend-design](.agents/skills/frontend-design/SKILL.md)                         | Guide visual direction for new UI or an explicitly requested redesign while preserving the project's component and accessibility conventions. |
| [hallmark](.agents/skills/hallmark/SKILL.md)                                       | Design a new website or page, or use it when requested by name. Apply it to an existing design only when explicitly invoked.                  |
| [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md) | Evaluate React and Next.js rendering, data fetching, and bundle performance.                                                                  |
| [ponytail](.agents/skills/ponytail/SKILL.md)                                       | Keep code changes small and avoid unnecessary abstractions while meeting the engineering and verification requirements.                       |
| [backlog](.agents/skills/backlog/SKILL.md)                                         | On explicit request, turn a feature idea into a backlog of vertical user stories.                                                             |
| [story](.agents/skills/story/SKILL.md)                                             | On explicit request, refine one backlog story into acceptance criteria and an implementation plan.                                            |
| [pair](.agents/skills/pair/SKILL.md)                                               | On explicit request, work through a refined story in small, test-driven pair-programming steps.                                               |
| `context7-mcp`                                                                     | Use this user-installed skill to retrieve current library and platform documentation through Context7.                                        |

## Configured MCP servers

| Server      | Use                                                                                                                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `context7`  | Fetch current documentation for libraries, frameworks, SDKs, APIs, CLIs, and cloud services. Start with `resolve-library-id` unless an exact library ID is supplied, then use `query-docs` for each distinct concept. Match the version used by the project and cross-check the installed Next.js guides when applicable. |
| `node_repl` | Run temporary JavaScript or TypeScript checks in a persistent session when useful. Use the repository's standard verification commands for project checks.                                                                                                                                                                |

Server configuration is user-scoped. Check which tools the current session exposes before relying on a configured server.

<!-- END:ni-wallet-project-context -->

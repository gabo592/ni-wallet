---
name: playwright-cli
description: Run exploratory browser checks with playwright-cli, including snapshots, interactions, screenshots and traces.
allowed-tools: Bash(playwright-cli:*) Bash(npx playwright:*) Bash(npx --no-install playwright:*)
---

# Playwright CLI

Use the existing Playwright suite for repeatable E2E tests. For exploratory checks, open the authorized test target, take a snapshot, act on fresh refs, and close the browser session you opened. Preserve existing user sessions and follow the repository restrictions on Auth fixtures.

- Use the [command reference](commands.md) for CLI setup, Windows quoting, snapshots, locator targeting, tabs, storage and device emulation. Read the section for the current action.
- For repeatable tests, see [Playwright tests](references/playwright-tests.md) or [test generation](references/test-generation.md).
- For debugging, see [network mocking](references/request-mocking.md), [tracing](references/tracing.md) or [video](references/video-recording.md) as needed.

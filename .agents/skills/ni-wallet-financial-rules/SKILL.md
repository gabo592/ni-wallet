---
name: ni-wallet-financial-rules
description: Design, implement, review or test Ni Wallet monetary behavior across accounts, balances, transactions, transfers, budgets and reports. Skip authentication, profile-only changes and purely visual work that leaves financial meaning unchanged.
---

# Ni Wallet financial rules

Read the relevant feature, migrations and tests before changing behavior. Distinguish existing implementation, agreed product rules and open decisions. These instructions do not establish that any financial module has shipped.

## Establish the contract

Describe the operation with a small before-and-after example. Identify the owner, currencies, effective date, affected balances and report totals. Check the root AGENTS.md and supabase/README.md. Ask only about unresolved choices that change the requested outcome. Keep examples in tests or design discussions, never in production data.

## Apply agreed first-release rules

- Each account has one currency, either NIO (C$) or USD (US$). Use account-currency cents for balances and totals. A movement may have a different original currency. Preserve the original amount, actual posted amount, rate in NIO per USD, source and optional date-specific BCN reference. Round calculated postings half up once to cents. Actual posted amounts take precedence. Never revalue historical postings when rates change.
- For cross-currency transfers, capture both actual positive amounts. Debit the source amount and credit the destination amount exactly. Derive the rate as destination units per source unit and label the direction. For example, 365 NIO sent and 10 USD received imply 10/365 USD per NIO, or 36.50 NIO per USD in reverse. Never reconstruct either amount from a rounded rate.
- Reject an expense that would leave a negative balance. Allow an expense equal to the balance. Enforce this atomically even when the UI shows a stale balance. With 100 NIO available, two simultaneous expenses of 70 NIO must yield one success, one rejection and 30 NIO remaining. An insufficient-funds rejection must leave no expense or balance change.
- For movements, require a compatible category, reject future dates in the profile timezone, and check every affected daily closing after backdated creates, edits and soft deletes. Account changes must keep the same denomination. Confirm policies for other debits, fees and credit accounts when relevant. The expense rule alone does not settle these cases.

## Preserve monetary meaning

- Treat the profile default currency as a preference for new records and reports. Changing it must leave historical amounts and currencies intact. The profile migration supports NIO and USD and defaults to NIO.
- Keep currency attached to each amount. Group totals by currency until an explicit valuation policy defines rate source, direction, time and rounding. Never add raw amounts across currencies.
- Define scale, range and rounding before persistence. Use exact arithmetic throughout parsing, storage, RPC transport and aggregation. Consider integer minor units or exact decimal strings backed by Postgres numeric. Check SDK serialization for precision loss. Keep localized display separate from canonical values.
- For budgets and reports, establish the effective date, reporting timezone, period boundaries, eligible movements and treatment of refunds. For timestamps use inclusive start and exclusive end in the agreed timezone. Preserve date-only entries as calendar dates.

## Protect writes

Verify identity and access to every referenced resource, including both transfer accounts. Enforce ownership with RLS. Recheck balance-dependent conditions inside the same Postgres transaction as the write. Ensure concurrent submissions and retries cannot duplicate a movement or leave partial effects. Define how edits, reversals and deletions affect balances before implementing them.

## Verify the affected invariants

- Check exact arithmetic with 0.10 plus 0.20, precision limits, excess decimals and serialization round trips.
- For transfers, simulate failure after the first write, repeated submission, concurrent debits and an unauthorized destination. Verify every affected balance and record after rollback.
- For reports, check adjacent periods at midnight, changed profile preferences and mixed currencies. Reconcile totals against known movements.
- Use unit tests for calculations, local pgTAP or integration tests for database guarantees and Playwright for visible behavior. State which checks ran and which guarantees remain unverified.

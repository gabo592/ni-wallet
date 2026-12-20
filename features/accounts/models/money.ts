import type { Account, Currency } from './types';

export function totals(accounts: Account[]) {
  const result: Record<Currency, bigint> = { NIO: BigInt(0), USD: BigInt(0) };
  for (const account of accounts) {
    if (!account.archived)
      result[account.currency] += BigInt(account.balance_cents);
  }
  return result;
}

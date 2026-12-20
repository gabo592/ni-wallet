import type { Account, Currency } from './types';

// Validated input has at most 14 digits including cents, below MAX_SAFE_INTEGER.
export function parseCents(value: string) {
  const [whole, fraction = ''] = value.split(/[.,]/);
  return Number(whole + fraction.padEnd(2, '0'));
}
export function totals(accounts: Account[]) {
  const result: Record<Currency, bigint> = { NIO: BigInt(0), USD: BigInt(0) };
  for (const account of accounts) {
    if (!account.archived)
      result[account.currency] += BigInt(account.opening_cents);
  }
  return result;
}
export function money(cents: number | bigint, currency: Currency) {
  const digits = cents.toString().padStart(3, '0');
  const whole = BigInt(digits.slice(0, -2)).toLocaleString('en-US');
  return (
    (currency === 'NIO' ? 'C$' : 'US$') + ' ' + whole + '.' + digits.slice(-2)
  );
}

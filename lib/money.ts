import type { Enums } from '@/lib/supabase/types';
type Currency = Enums<'account_currency'>;
// Validated input has at most 14 digits including cents, below MAX_SAFE_INTEGER.
export function parseCents(value: string) {
  const [whole, fraction = ''] = value.split(/[.,]/);
  return Number(whole + fraction.padEnd(2, '0'));
}
export function money(cents: number | bigint, currency: Currency): string {
  if (cents < 0) return '−' + money(-BigInt(cents), currency);
  const digits = cents.toString().padStart(3, '0');
  const whole = BigInt(digits.slice(0, -2)).toLocaleString('en-US');
  return (
    (currency === 'NIO' ? 'C$' : 'US$') + ' ' + whole + '.' + digits.slice(-2)
  );
}

export function decimal(cents: number | bigint) {
  const value = cents.toString().padStart(3, '0');
  return value.slice(0, -2) + '.' + value.slice(-2);
}

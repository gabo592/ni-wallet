import { z } from 'zod';
import { parseCents } from '@/lib/money';
const currency = z.enum(['USD', 'NIO']);
const amount = z
  .string()
  .regex(
    /^\d{1,12}([.,]\d{1,2})?$/,
    'Ingresa un importe con hasta dos decimales.',
  )
  .refine((v) => /[1-9]/.test(v), 'El importe debe ser positivo.');
const id = z.uuid('Selecciona una opción.');
export const brands = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  discover: 'Discover',
  diners: 'Diners Club',
  other: 'Otra',
};
const brand = z.enum(
  ['visa', 'mastercard', 'amex', 'discover', 'diners', 'other'],
  { error: 'Selecciona la marca.' },
);
const optionalDate = z
  .union([z.literal(''), z.iso.date('Ingresa una fecha válida.')])
  .optional();
const reported = z
  .string()
  .regex(
    /^(?:\d{1,12}(?:[.,]\d{1,2})?)?$/,
    'Ingresa un saldo con hasta dos decimales.',
  )
  .optional();
const identity = z.object({ id });
const operation = identity.extend({
  date: z.iso.date('Selecciona una fecha válida.'),
  description: z.string().trim().max(200, 'Usa hasta 200 caracteres.'),
  originalCurrency: currency,
  postedCurrency: currency,
  original: amount,
  posted: amount,
});
const cardDetails = identity.extend({
  nextCutoff: optionalDate,
  nextPayment: optionalDate,
  previousNio: reported,
  previousUsd: reported,
  reportedNio: reported,
  reportedUsd: reported,
  brand,
  lastFour: z
    .union([
      z.literal(''),
      z.string().regex(/^[0-9]{4}$/, 'Ingresa exactamente cuatro dígitos.'),
    ])
    .optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa un nombre.')
    .max(60, 'Usa hasta 60 caracteres.'),
  currency,
  limit: amount,
});
export const schema = z
  .discriminatedUnion('kind', [
    cardDetails.extend({ kind: z.literal('card') }),
    cardDetails.extend({ kind: z.literal('edit') }),
    operation.extend({ kind: z.literal('purchase'), card: id, category: id }),
    operation.extend({ kind: z.literal('payment'), card: id, origin: id }),
  ])
  .superRefine((v, ctx) => {
    if (v.kind === 'card' || v.kind === 'edit') return;
    if (
      v.originalCurrency === v.postedCurrency &&
      parseCents(v.original) !== parseCents(v.posted)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['posted'],
        message: 'Los importes en la misma moneda deben coincidir.',
      });
  });
export type Command = z.infer<typeof schema>;
const option = z.object({ id, name: z.string() });
const cents = z.string().regex(/^\d+$/);
export const workspace = z.object({
  today: z.iso.date(),
  cards: z.array(
    option.extend({
      brand,
      deleted_at: z.string().nullish(),
      next_cutoff: z.iso.date().nullish(),
      next_payment: z.iso.date().nullish(),
      previous_nio_cents: z.int().nonnegative().nullish(),
      previous_usd_cents: z.int().nonnegative().nullish(),
      reported_nio_cents: z.int().nonnegative().nullish(),
      reported_usd_cents: z.int().nonnegative().nullish(),
      last_four: z.string().nullable(),
      currency,
      limit_cents: z.int(),
      usd: cents,
      nio: cents,
    }),
  ),
  accounts: z.array(option.extend({ currency, archived: z.boolean() })),
  categories: z.array(option),
  operations: z.array(
    z.object({
      id,
      kind: z.enum(['purchase', 'payment', 'transfer']),
      origin: id.nullable(),
      destination: id.nullable(),
      card_id: id.nullable(),
      category_id: id.nullable(),
      operation_date: z.iso.date(),
      description: z.string(),
      original_currency: currency,
      posted_currency: currency,
      original_cents: z.int(),
      posted_cents: z.int(),
    }),
  ),
});
export type Workspace = z.infer<typeof workspace>;
export function available(card: Workspace['cards'][number], rate: string) {
  const same = BigInt(card.currency === 'USD' ? card.usd : card.nio);
  const other = BigInt(card.currency === 'USD' ? card.nio : card.usd);
  let result = BigInt(card.limit_cents) - same;
  if (other) {
    if (!/^\d{1,6}([.,]\d{1,16})?$/.test(rate) || !/[1-9]/.test(rate))
      return null;
    const [whole, fraction = ''] = rate.replace(',', '.').split('.');
    const scale = BigInt(10) ** BigInt(fraction.length);
    const units = BigInt(whole + fraction);
    const [n, d] =
      card.currency === 'USD' ? [other * scale, units] : [other * units, scale];
    result -= (BigInt(2) * n + d) / (BigInt(2) * d);
  }
  return result;
}

export function nextMonthlyDate(
  anchor: string | null | undefined,
  today: string,
) {
  if (!anchor) return null;
  const day = Number(anchor.slice(8, 10));
  const month = new Date(today.slice(0, 7) + '-01T00:00:00Z');
  function occurrence() {
    const last = new Date(month);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    return (
      month.toISOString().slice(0, 7) +
      '-' +
      String(Math.min(day, last.getUTCDate())).padStart(2, '0')
    );
  }
  const current = occurrence();
  if (current >= today) return current;
  month.setUTCMonth(month.getUTCMonth() + 1);
  return occurrence();
}

import { z } from 'zod';
import { Constants } from '@/lib/supabase/types';
import { decimal, parseCents } from '@/lib/money';

const enums = Constants.public.Enums;
const kind = z.enum(enums.category_kind);
const currency = z.enum(enums.account_currency);
const id = z.uuid('Selecciona una opción.');
const date = z.iso
  .date('Selecciona una fecha válida.')
  .refine((s) => s >= '0001-01-01', 'Fecha no válida.');
const amount = z
  .string()
  .regex(/^\d{1,12}([.,]\d{1,2})?$/, 'Usa hasta 12 enteros y 2 decimales.')
  .refine((s) => /[1-9]/.test(s), 'El monto debe ser mayor que cero.');
export const rateSchema = z
  .string()
  .regex(/^\d{1,6}([.,]\d{1,16})?$/, 'Usa hasta 6 enteros y 16 decimales.')
  .refine((s) => /[1-9]/.test(s), 'La tasa debe ser positiva.');
const source = z.enum(['manual', 'effective', 'bcn']);
const identity = { id, revision: z.int().nonnegative() };
const base = {
  ...identity,
  account: id,
  category: id,
  kind,
  date,
  currency,
  description: z.string().trim().max(200, 'Usa hasta 200 caracteres.'),
};
export const formSchema = z
  .object({
    ...base,
    denomination: currency,
    original: amount,
    applied: z.string(),
    rate: z.string(),
    reference: z.union([rateSchema, z.literal('')]),
    source,
  })
  .superRefine((v, ctx) => {
    if (v.currency === v.denomination) return;
    const key = v.source === 'effective' ? 'applied' : 'rate';
    const result = (key === 'rate' ? rateSchema : amount).safeParse(v[key]);
    if (!result.success)
      ctx.addIssue({
        code: 'custom',
        path: [key],
        message: result.error.issues[0].message,
      });
    else if (!amount.safeParse(conversion(v).applied).success)
      ctx.addIssue({
        code: 'custom',
        path: ['original'],
        message: 'La conversión debe estar entre 0.01 y 999999999999.99.',
      });
  });
export type Draft = z.infer<typeof formSchema>;
export const commandSchema = z.union([
  formSchema,
  z.strictObject({ ...identity, delete: z.literal(true) }),
]);
export type Command = z.infer<typeof commandSchema>;
export type Result =
  | { ok: true }
  | {
      ok: false;
      message: string;
      errors?: Partial<Record<keyof Draft, string[]>>;
    };

function rounded(n: bigint, d: bigint) {
  return (n * BigInt(2) + d) / (BigInt(2) * d);
}
const scale = BigInt('10000000000000000');
export function conversion(v: Draft) {
  const original = amount.safeParse(v.original).success
    ? BigInt(parseCents(v.original))
    : BigInt(0);
  if (v.currency === v.denomination)
    return { rate: '', applied: decimal(original) };
  const dollars = v.currency === 'USD';
  if (v.source === 'effective') {
    if (!original || !amount.safeParse(v.applied).success)
      return { rate: '', applied: v.applied };
    const applied = BigInt(parseCents(v.applied));
    const n = rounded(
      (dollars ? applied : original) * scale,
      dollars ? original : applied,
    )
      .toString()
      .padStart(17, '0');
    return {
      rate: (n.slice(0, -16) + '.' + n.slice(-16)).replace(/\.?0+$/, ''),
      applied: v.applied,
    };
  }
  const rate = v.rate.replace(',', '.');
  if (!rateSchema.safeParse(rate).success) return { rate, applied: '' };
  const [whole, frac = ''] = rate.split('.');
  const units = BigInt(whole + frac.padEnd(16, '0'));
  return {
    rate,
    applied: decimal(
      dollars
        ? rounded(original * units, scale)
        : rounded(original * scale, units),
    ),
  };
}

const option = { id, name: z.string(), archived: z.boolean() };
const integer = z.string().regex(/^\d+$/);
export const pageSchema = z.object({
  accounts: z.array(z.object({ ...option, currency, balance: integer })),
  categories: z.array(
    z.object({
      ...option,
      kind,
      icon: z.enum(enums.category_icon),
      color: z.enum(enums.category_color),
    }),
  ),
  count: z.int(),
  totals: z.array(z.object({ currency, income: integer, expense: integer })),
  rows: z.array(
    z.object({
      ...base,
      card: z.object({ name: z.string(), currency }).nullish(),
      original: z.int(),
      applied: z.int(),
      source: source.nullable(),
      rate: z.string().nullable(),
      reference: z.string().nullable(),
    }),
  ),
});
export type HistoryData = z.infer<typeof pageSchema>;
export type Row = HistoryData['rows'][number];
export type Params = Record<string, string | string[] | undefined>;
export function filtersFor(params: Params, today: string) {
  const requestedDay = date.optional().catch(undefined).parse(params.day);
  const m = z
    .string()
    .regex(/^(?!0000)\d{4}-(?:0[1-9]|1[012])$/)
    .refine((s) => s <= today.slice(0, 7))
    .catch(today.slice(0, 7))
    .parse(params.month ?? requestedDay?.slice(0, 7));
  const start = m + '-01';
  const next = new Date(start + 'T00:00:00Z');
  next.setUTCMonth(next.getUTCMonth() + 1);
  const end = next.toISOString().slice(0, 10);
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(80000000)
    .catch(1)
    .parse(params.page);
  const filter = z
    .object({
      account: id.optional().catch(undefined),
      category: id.optional().catch(undefined),
      kind: kind.optional().catch(undefined),
      search: z.string().trim().max(100).catch(''),
    })
    .parse(params);
  const day = requestedDay?.startsWith(m) ? requestedDay : undefined;
  return {
    ...filter,
    day,
    month: m,
    page,
    start: day ?? start,
    end: day
      ? new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10)
      : end,
    offset: (page - 1) * 25,
  };
}
export type Data = HistoryData & {
  today: string;
  filters: ReturnType<typeof filtersFor>;
};

export function historyHref(
  filters: Pick<
    Data['filters'],
    'month' | 'day' | 'account' | 'category' | 'search' | 'page'
  > & { kind?: string },
  today: string,
) {
  const { month, day, kind, search, account, category, page } = filters;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({
    month: !day && month !== today.slice(0, 7) ? month : undefined,
    day,
    kind,
    search,
    account,
    category,
    page: page > 1 ? String(page) : undefined,
  })) {
    if (value) query.set(key, value);
  }
  return query.size ? '/transactions?' + query : '/transactions';
}

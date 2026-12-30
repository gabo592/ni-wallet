import { z } from 'zod';
import { money } from '@/lib/money';

const currency = z.enum(['NIO', 'USD']);
export const budgetMonth = z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/);
const positiveCents = z.string().regex(/^[1-9]\d{0,13}$/);

export const budgetKey = z.object({
  month: budgetMonth,
  categoryId: z.uuid('Selecciona una categoría.'),
  currency,
});

export const budgetCommand = budgetKey.extend({
  mode: z.enum(['create', 'edit']),
  limit: z
    .string()
    .regex(
      /^\d{1,12}([.,]\d{1,2})?$/,
      'Ingresa un límite con hasta dos decimales.',
    )
    .refine(
      (value) => /[1-9]/.test(value),
      'El límite debe ser mayor que cero.',
    ),
});

export const budgetData = z.object({
  month: budgetMonth,
  today: z.iso.date(),
  defaultCurrency: currency,
  categories: z.array(z.object({ id: z.uuid(), name: z.string() })),
  budgets: z.array(
    z.object({
      categoryId: z.uuid(),
      categoryName: z.string(),
      currency,
      limitCents: positiveCents,
      spentCents: z.string().regex(/^\d+$/),
    }),
  ),
});

export type BudgetCommand = z.infer<typeof budgetCommand>;
export type BudgetData = z.infer<typeof budgetData>;
export type MonthlyBudget = BudgetData['budgets'][number];
export type BudgetResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      errors?: Partial<Record<keyof BudgetCommand, string[]>>;
    };

export function budgetAmounts(budget: MonthlyBudget) {
  const { currency } = budget;
  const limit = BigInt(budget.limitCents);
  const spent = BigInt(budget.spentCents);
  const remaining = limit - spent;
  return {
    limit: money(limit, currency),
    spent: money(spent, currency),
    remaining: money(remaining < BigInt(0) ? -remaining : remaining, currency),
    exceeded: remaining < BigInt(0),
    progress: spent >= limit ? 100 : Number((spent * BigInt(100)) / limit),
  };
}

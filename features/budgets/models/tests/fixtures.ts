import type { BudgetCommand, BudgetData, MonthlyBudget } from '../schemas';

export const category = {
  id: '70000000-0000-4000-8000-000000000007',
  name: 'Alimentación',
};
export const monthlyBudget: MonthlyBudget = {
  categoryId: category.id,
  categoryName: category.name,
  currency: 'NIO',
  limitCents: '50000',
  spentCents: '37500',
};
export const data: BudgetData = {
  month: '2025-01',
  today: '2025-01-31',
  defaultCurrency: 'NIO',
  categories: [category],
  budgets: [monthlyBudget],
};
export const command: BudgetCommand = {
  mode: 'create',
  month: data.month,
  currency: 'NIO',
  categoryId: category.id,
  limit: '500.25',
};

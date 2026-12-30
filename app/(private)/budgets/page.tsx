import type { Metadata } from 'next';
import { BudgetsScreen } from '@/features/budgets/ui/budgets-screen';

export const metadata: Metadata = { title: 'Presupuestos' };

export default function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  return <BudgetsScreen params={searchParams} />;
}

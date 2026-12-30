import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getBudgets } from '../server/queries';
import { BudgetsPanel } from './budgets-panel';

type Props = { params: Promise<{ month?: string | string[] }> };

async function Content({ params }: Props) {
  const { month } = await params;
  const data = await getBudgets(month);
  return <BudgetsPanel key={data.month} data={data} />;
}

export function BudgetsScreen(props: Props) {
  return (
    <Suspense
      fallback={
        <Skeleton
          role="status"
          aria-label="Cargando presupuestos"
          className="h-48 w-full"
        />
      }
    >
      <Content {...props} />
    </Suspense>
  );
}

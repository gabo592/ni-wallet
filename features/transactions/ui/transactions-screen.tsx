import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import type { Params } from '../models/schemas';
import { getHistory } from '../server/queries';
import { getWorkspace } from '@/features/cards/server/queries';
import { CardMovementActions } from '@/features/cards/ui/card-movement-actions';
import { lookupRate } from '../server/actions';
import { MovementsPanel } from './movements-panel';

async function History({ params }: { params: Promise<Params> }) {
  const [data, workspace] = await Promise.all([
    params.then(getHistory),
    getWorkspace(),
  ]);
  const reference = workspace.cards.some((card) => !card.deleted_at)
    ? await lookupRate(workspace.today)
    : null;
  return (
    <MovementsPanel
      data={data}
      cardActions={
        <CardMovementActions
          data={{ ...workspace, operations: [] }}
          reference={reference}
        />
      }
    />
  );
}
export function TransactionsScreen({ params }: { params: Promise<Params> }) {
  return (
    <section
      id="transactions-screen"
      data-test-id="transactions-screen"
      className="mx-auto w-full min-w-0 max-w-5xl pb-6 lg:pt-4"
    >
      <Suspense
        fallback={
          <Skeleton
            role="status"
            aria-label="Cargando movimientos"
            className="h-48 w-full"
          />
        }
      >
        <History params={params} />
      </Suspense>
    </section>
  );
}

import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { CardHistoryScreen } from '@/features/cards/ui/card-history-screen';
import type { HistoryParams } from '@/features/cards/models/card-history';

export const metadata = { title: 'Historial de tarjeta' };

export default function CardHistoryPage(props: {
  params: Promise<{ cardId: string }>;
  searchParams: Promise<HistoryParams>;
}) {
  return (
    <Suspense
      fallback={
        <Skeleton
          role="status"
          aria-label="Cargando historial de tarjeta"
          className="h-48 w-full"
        />
      }
    >
      <CardHistoryScreen {...props} />
    </Suspense>
  );
}

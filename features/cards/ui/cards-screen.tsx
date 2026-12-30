import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getWorkspace } from '../server/queries';
import { CardsPanel } from './cards-panel';
type Props = { quote: (date: string) => Promise<string | null> };
async function Content({ quote }: Props) {
  const data = await getWorkspace();
  return (
    <CardsPanel
      data={{ ...data, operations: [] }}
      reference={data.cards.length ? await quote(data.today) : null}
    />
  );
}
export function CardsScreen(props: Props) {
  return (
    <Suspense
      fallback={
        <Skeleton
          role="status"
          aria-label="Cargando tarjetas"
          className="h-48 w-full"
        />
      }
    >
      <Content {...props} />
    </Suspense>
  );
}

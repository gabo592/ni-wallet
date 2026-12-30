'use client';
import { Button } from '@/components/ui/button';
import { useCards } from '../hooks/use-cards';
import type { Workspace } from '../models/schemas';
import { CardForm } from './card-form';

export function CardMovementActions({
  data,
  reference,
}: {
  data: Workspace;
  reference: string | null;
}) {
  const cards = useCards(data, reference);
  if (!cards.active.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        disabled={!data.categories.length}
        onClick={() => cards.open('purchase')}
      >
        Registrar compra con tarjeta
      </Button>
      <Button
        variant="outline"
        disabled={!cards.accounts.length}
        onClick={() => cards.open('payment')}
      >
        Pagar tarjeta
      </Button>
      <CardForm data={data} controller={cards} />
    </div>
  );
}

'use client';
import { ChevronDown, CreditCard, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonGroupSeparator } from '@/components/ui/button-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
    <>
      <ButtonGroupSeparator className="bg-primary-foreground/30" />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Más acciones de movimientos"
          render={<Button size="lg" className="w-9 px-0" />}
        >
          <ChevronDown aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-64 max-w-(--available-width)"
        >
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!data.categories.length}
              onClick={() => cards.open('purchase')}
            >
              <CreditCard aria-hidden />
              Registrar compra con tarjeta
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!cards.accounts.length}
              onClick={() => cards.open('payment')}
            >
              <Wallet aria-hidden />
              Pagar tarjeta
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <CardForm data={data} controller={cards} />
    </>
  );
}

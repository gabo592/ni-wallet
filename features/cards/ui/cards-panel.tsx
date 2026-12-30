'use client';
import Image from 'next/image';
import Link from 'next/link';
import { CreditCard, Plus, Pencil, Trash2, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel } from '@/components/ui/field';
import { Card, CardContent } from '@/components/ui/card';
import { CardForm } from './card-form';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { useCards } from '../hooks/use-cards';
import {
  available,
  brands,
  nextMonthlyDate,
  type Workspace,
} from '../models/schemas';
import { money } from '@/lib/money';
function billingDate(value: string | null | undefined) {
  return value
    ? new Intl.DateTimeFormat('es-NI', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(new Date(value))
    : 'Sin configurar';
}
export function CardsPanel({
  data,
  reference,
}: {
  data: Workspace;
  reference: string | null;
}) {
  const c = useCards(data, reference);
  const mobile = useIsMobile();
  const DetailRoot = mobile ? Drawer : Dialog;
  const DetailContent = mobile ? DrawerContent : DialogContent;
  const DetailHeader = mobile ? DrawerHeader : DialogHeader;
  const DetailTitle = mobile ? DrawerTitle : DialogTitle;
  const DetailDescription = mobile ? DrawerDescription : DialogDescription;
  return (
    <section
      id="cards-screen"
      data-test-id="cards-screen"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-6 lg:pt-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Tarjetas de crédito
        </h1>
        <Button
          id="new-card"
          data-test-id="new-card"
          onClick={() => c.open('card')}
        >
          <Plus /> Nueva tarjeta
        </Button>
      </header>
      {!c.active.length && (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          Agrega tu primera tarjeta de crédito.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {c.active.map((card) => {
          const free = available(card, c.rate);
          return (
            <Card key={card.id}>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {brands[card.brand]}{' '}
                      {card.last_four && '· •••• ' + card.last_four}
                    </p>
                    <h2 className="text-xl font-semibold wrap-anywhere">
                      {card.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {card.brand === 'other' ? (
                      <CreditCard
                        aria-hidden
                        className="size-6 text-muted-foreground"
                      />
                    ) : (
                      <Image
                        src={'/card-brands/' + card.brand + '.svg'}
                        width={68}
                        height={32}
                        className="h-8 w-full object-contain"
                        alt={'Logo de ' + brands[card.brand]}
                      />
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Disponible estimado
                  </p>
                  <p className="text-2xl font-semibold tabular-nums">
                    {free === null
                      ? 'Ingresa una tasa'
                      : money(free, card.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Límite compartido · {money(card.limit_cents, card.currency)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    id={'details-' + card.id}
                    data-test-id={'details-' + card.id}
                    aria-label={'Ver detalles de ' + card.name}
                    onClick={() => c.showDetail(card.id)}
                  >
                    Ver detalles
                  </Button>
                  <Link
                    href={'/cards/' + card.id}
                    className={buttonVariants({ variant: 'ghost' })}
                    aria-label={'Ver historial de ' + card.name}
                  >
                    Ver historial
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {data.cards.length > 0 && (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer font-medium">
            Tipo de cambio del disponible
          </summary>
          <Field className="mt-3 max-w-sm">
            <FieldLabel htmlFor="valuation-rate">
              Tipo de cambio para el disponible · C$ por US$ 1
            </FieldLabel>
            <Input
              id="valuation-rate"
              data-test-id="valuation-rate"
              value={c.rate}
              inputMode="decimal"
              onChange={(e) => c.setRate(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {reference
                ? 'BCN · ' + data.today + ' · ' + reference
                : 'Puedes ingresar la tasa de tu emisor.'}
            </p>
          </Field>
        </details>
      )}
      {c.deleted.length > 0 && (
        <section aria-label="Tarjetas eliminadas" className="space-y-2">
          <h2 className="font-medium">Tarjetas eliminadas</h2>
          <ul className="divide-y">
            {c.deleted.map((card) => (
              <li
                key={card.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>{card.name}</span>
                <Link
                  href={'/cards/' + card.id}
                  className={buttonVariants({ variant: 'ghost' })}
                  aria-label={'Ver historial de ' + card.name}
                >
                  Ver historial
                </Link>
                <Button
                  variant="outline"
                  aria-label={'Ver ' + card.name + ' eliminada'}
                  onClick={() => c.showDetail(card.id)}
                >
                  Ver detalles
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <DetailRoot
        open={Boolean(c.detail)}
        onOpenChange={c.detail ? () => c.showDetail(null) : undefined}
        {...(mobile ? { showSwipeHandle: true } : {})}
      >
        <DetailContent
          {...(mobile
            ? {}
            : {
                showCloseButton: false,
                className: 'flex max-h-[90dvh] flex-col sm:max-w-xl',
              })}
        >
          {c.detail &&
            ((card) => (
              <>
                <DetailHeader className="relative pr-10">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Cerrar"
                    id="close-card-details"
                    data-test-id="close-card-details"
                    className="absolute top-2 right-2"
                    disabled={c.statusPending}
                    onClick={() => c.showDetail(null)}
                  >
                    <X />
                  </Button>
                  <DetailTitle>{card.name}</DetailTitle>
                  <DetailDescription>
                    {card.deleted_at
                      ? 'Tarjeta eliminada. Su historial sigue disponible.'
                      : 'Fechas mensuales, saldos y acciones de la tarjeta.'}
                  </DetailDescription>
                </DetailHeader>
                <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-4">
                  <div className="grid grid-cols-2 gap-3 border-y py-3 text-sm">
                    <div>
                      Movimientos netos en córdobas
                      <p className="font-medium">
                        {money(BigInt(card.nio), 'NIO')}
                      </p>
                    </div>
                    <div>
                      Movimientos netos en dólares
                      <p className="font-medium">
                        {money(BigInt(card.usd), 'USD')}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Próximo corte</dt>
                      <dd>
                        {billingDate(
                          nextMonthlyDate(card.next_cutoff, data.today),
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Próximo pago</dt>
                      <dd>
                        {billingDate(
                          nextMonthlyDate(card.next_payment, data.today),
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="space-y-1 text-sm">
                    <p className="text-muted-foreground">
                      Saldo actual total informado
                    </p>
                    <p className="flex flex-wrap gap-x-4 tabular-nums">
                      <span>
                        {card.reported_nio_cents == null
                          ? 'C$ —'
                          : money(card.reported_nio_cents, 'NIO')}
                      </span>
                      <span>
                        {card.reported_usd_cents == null
                          ? 'US$ —'
                          : money(card.reported_usd_cents, 'USD')}
                      </span>
                    </p>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-muted-foreground">
                      Deuda pendiente del corte anterior
                    </p>
                    <div className="flex flex-wrap gap-x-4 tabular-nums">
                      <span>
                        {card.previous_nio_cents == null
                          ? 'C$ —'
                          : money(card.previous_nio_cents, 'NIO')}
                      </span>
                      <span>
                        {card.previous_usd_cents == null
                          ? 'US$ —'
                          : money(card.previous_usd_cents, 'USD')}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {card.deleted_at ? (
                      <Button
                        disabled={c.statusPending}
                        onClick={() => void c.setStatus()}
                      >
                        Restaurar tarjeta
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="secondary"
                          aria-label={'Editar ' + card.name}
                          onClick={() => c.open('edit', card.id)}
                        >
                          <Pencil />
                          Editar tarjeta
                        </Button>
                        {c.deleting ? (
                          <>
                            <p role="status" className="w-full text-sm">
                              La tarjeta dejará de estar disponible para compras
                              y pagos. Podrás restaurarla y conservarás su
                              historial.
                            </p>
                            <Button
                              variant="outline"
                              disabled={c.statusPending}
                              onClick={() => c.setDeleting(false)}
                            >
                              Cancelar eliminación
                            </Button>
                            <Button
                              variant="destructive"
                              disabled={c.statusPending}
                              onClick={() => void c.setStatus()}
                            >
                              <Trash2 />
                              Confirmar eliminación
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="destructive"
                            onClick={() => c.setDeleting(true)}
                          >
                            <Trash2 />
                            Eliminar tarjeta
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            ))(c.detail)}
        </DetailContent>
      </DetailRoot>
      <CardForm data={data} controller={c} />
    </section>
  );
}

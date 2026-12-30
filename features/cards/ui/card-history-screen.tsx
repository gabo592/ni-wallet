import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { money } from '@/lib/money';
import { historyPageSize, type HistoryParams } from '../models/card-history';
import { getCardHistory } from '../server/card-history';

const dateFormat = new Intl.DateTimeFormat('es-NI', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

function formatDate(date: string) {
  return dateFormat.format(new Date(date));
}

export async function CardHistoryScreen({
  params,
  searchParams,
}: {
  params: Promise<{ cardId: string }>;
  searchParams: Promise<HistoryParams>;
}) {
  const [{ cardId }, filters] = await Promise.all([params, searchParams]);
  const { card, today, window, rows, count } = await getCardHistory(
    cardId,
    filters,
  );
  const base = '/cards/' + card.id;
  const statements = window.view === 'statements';
  const selection = statements
    ? { view: 'statements', cycle: window.cycle?.month }
    : {
        period: window.period,
        ...(window.period === 'custom'
          ? { from: window.start, to: window.end }
          : { anchor: window.end }),
      };
  function href(values: Record<string, string | undefined>) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) query.set(key, value);
    }
    return base + '?' + query;
  }
  const outline = buttonVariants({ variant: 'outline' });
  const pageCount = Math.ceil(count / historyPageSize);

  return (
    <section className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5 pb-6 lg:pt-4">
      <header className="space-y-2">
        <Link href="/cards" className={buttonVariants({ variant: 'ghost' })}>
          <ArrowLeft aria-hidden /> Tarjetas
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">
          {card.name}
        </h1>
      </header>

      <nav aria-label="Vistas de la tarjeta" className="flex flex-wrap gap-2">
        <Link
          href={base}
          aria-current={!statements ? 'page' : undefined}
          className={buttonVariants({
            variant: statements ? 'outline' : 'default',
          })}
        >
          Historial de compras
        </Link>
        <Link
          href={href({ view: 'statements' })}
          aria-current={statements ? 'page' : undefined}
          className={buttonVariants({
            variant: statements ? 'default' : 'outline',
          })}
        >
          Estados de cuenta
        </Link>
      </nav>

      {window.view === 'purchases' ? (
        <section
          aria-label="Filtros del historial"
          className="space-y-3 rounded-xl border p-4"
        >
          <nav
            aria-label="Períodos de compras"
            className="flex flex-wrap gap-2"
          >
            <Link
              href={href({ period: 'week' })}
              aria-current={
                window.period === 'week' && window.end === today
                  ? 'true'
                  : undefined
              }
              className={buttonVariants({
                variant:
                  window.period === 'week' && window.end === today
                    ? 'secondary'
                    : 'outline',
              })}
            >
              Esta semana
            </Link>
            <Link
              href={base}
              aria-current={
                window.period === 'month' && window.end === today
                  ? 'true'
                  : undefined
              }
              className={buttonVariants({
                variant:
                  window.period === 'month' && window.end === today
                    ? 'secondary'
                    : 'outline',
              })}
            >
              Mes hasta hoy
            </Link>
          </nav>
          {window.period !== 'custom' && (
            <nav
              aria-label="Navegar por períodos"
              className="flex flex-wrap gap-2"
            >
              {window.previous && (
                <Link
                  className={outline}
                  href={href({
                    period: window.period,
                    anchor: window.previous,
                  })}
                >
                  {window.period === 'week'
                    ? 'Semana anterior'
                    : 'Mes anterior'}
                </Link>
              )}
              {window.next && (
                <Link
                  className={outline}
                  href={href({ period: window.period, anchor: window.next })}
                >
                  {window.period === 'week'
                    ? 'Semana siguiente'
                    : 'Mes siguiente'}
                </Link>
              )}
            </nav>
          )}
          <form key={window.start + window.end} action={base} method="get">
            <input type="hidden" name="period" value="custom" />
            <FieldGroup className="gap-3 sm:flex-row sm:items-end">
              <Field className="sm:w-auto">
                <FieldLabel htmlFor="history-from">Desde</FieldLabel>
                <Input
                  type="date"
                  id="history-from"
                  name="from"
                  max={today}
                  required
                  defaultValue={window.start}
                />
              </Field>
              <Field className="sm:w-auto">
                <FieldLabel htmlFor="history-to">Hasta</FieldLabel>
                <Input
                  type="date"
                  id="history-to"
                  name="to"
                  max={today}
                  required
                  defaultValue={window.end}
                />
              </Field>
              <Button type="submit" variant="outline">
                Aplicar rango
              </Button>
            </FieldGroup>
          </form>
          {window.invalid && (
            <p role="alert" className="text-sm text-destructive">
              Selecciona fechas válidas en orden y hasta hoy.
            </p>
          )}
        </section>
      ) : window.cycle ? (
        <section
          aria-label="Período de corte"
          className="space-y-3 rounded-xl border p-4"
        >
          <h2 className="font-semibold">
            {formatDate(window.cycle.start)} al {formatDate(window.cycle.close)}
          </h2>
          <p className="text-sm text-muted-foreground">
            {window.cycle.open ? 'Ciclo en curso. ' : ''}
            Vista estimada según el día de corte configurado. El día de cada
            corte se incluye en el ciclo que termina ese día.
          </p>
          <nav aria-label="Navegar por cortes" className="flex flex-wrap gap-2">
            {window.cycle.previous && (
              <Link
                className={outline}
                href={href({
                  view: 'statements',
                  cycle: window.cycle.previous,
                })}
              >
                Corte anterior
              </Link>
            )}
            {window.cycle.next && (
              <Link
                className={outline}
                href={href({ view: 'statements', cycle: window.cycle.next })}
              >
                Corte siguiente
              </Link>
            )}
          </nav>
        </section>
      ) : (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Configura el día de corte en los detalles de la tarjeta para consultar
          sus ciclos.
        </p>
      )}

      {(window.view === 'purchases' ? !window.invalid : window.cycle) && (
        <section
          aria-label={
            statements ? 'Movimientos del corte' : 'Compras del período'
          }
          className="rounded-xl border px-4 py-2"
        >
          {window.view === 'purchases' && (
            <h2 className="py-2 font-semibold">
              {formatDate(window.start)} al {formatDate(window.end)}
            </h2>
          )}
          {rows.length ? (
            <ul className="divide-y">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm"
                >
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-medium">
                      {row.description ||
                        (row.kind === 'payment' ? 'Pago de tarjeta' : 'Compra')}
                    </p>
                    <p className="text-muted-foreground">
                      <time dateTime={row.operation_date}>
                        {formatDate(row.operation_date)}
                      </time>
                      {statements &&
                        (row.kind === 'payment' ? ' · Pago' : ' · Compra')}
                    </p>
                  </div>
                  <div className="tabular-nums">
                    <p>{money(row.posted_cents, row.posted_currency)}</p>
                    {row.original_currency !== row.posted_currency && (
                      <p className="text-xs text-muted-foreground">
                        Original ·{' '}
                        {money(row.original_cents, row.original_currency)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-3 text-sm text-muted-foreground">
              {window.page > 1
                ? 'Esta página no tiene resultados.'
                : statements
                  ? 'No hay movimientos en este corte.'
                  : 'No hay compras en este período.'}
            </p>
          )}
        </section>
      )}

      {(window.page > 1 || pageCount > 1) && (
        <nav
          aria-label="Páginas del historial"
          className="flex flex-wrap items-center gap-2"
        >
          {window.page > 1 && (
            <Link
              href={href({
                ...selection,
                page: String(rows.length ? window.page - 1 : 1),
              })}
              className={outline}
            >
              {rows.length ? 'Anterior' : 'Primera página'}
            </Link>
          )}
          {rows.length > 0 && (
            <span className="text-sm text-muted-foreground">
              Página {window.page} de {pageCount}
            </span>
          )}
          {window.page < pageCount && (
            <Link
              href={href({ ...selection, page: String(window.page + 1) })}
              className={outline}
            >
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}

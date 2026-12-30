'use client';
import Link from 'next/link';
import Form from 'next/form';
import { Plus, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel, FieldGroup } from '@/components/ui/field';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { icons, colors } from '@/components/common/category-styles';
import { money } from '@/lib/money';
import type { Data } from '../models/schemas';
import { useMovements, useHistoryFilters } from '../hooks/use-movements';
import { MovementEditor } from './movement-editor';

function Filters({ data }: { data: Data }) {
  const { filters: f, choose } = useHistoryFilters(data.filters);
  const lists = {
    account: data.accounts,
    category: data.categories,
    kind: [
      { id: 'expense', name: 'Gastos' },
      { id: 'income', name: 'Ingresos' },
    ],
  };
  const names = { account: 'Cuentas', category: 'Categorías', kind: 'Tipos' };
  return (
    <Form
      action="/transactions"
      id="movement-filters"
      data-test-id="movement-filters"
    >
      <FieldGroup className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(['month', 'day', 'search'] as const).map((key) => (
          <Field key={key} className="min-w-0 gap-1">
            <FieldLabel htmlFor={'filter-' + key}>
              {{ month: 'Mes', day: 'Fecha exacta', search: 'Buscar' }[key]}
            </FieldLabel>
            <Input
              id={'filter-' + key}
              data-test-id={'filter-' + key}
              name={key}
              value={f[key] ?? ''}
              onChange={(event) => choose(key, event.target.value)}
              type={key === 'day' ? 'date' : key}
              maxLength={100}
            />
          </Field>
        ))}
        {(['account', 'category', 'kind'] as const).map((key) => (
          <Field key={key} className="min-w-0 gap-1">
            <FieldLabel htmlFor={'filter-' + key}>{names[key]}</FieldLabel>
            <input type="hidden" name={key} value={f[key] ?? ''} />
            <DropdownMenu>
              <DropdownMenuTrigger
                id={'filter-' + key}
                data-test-id={'filter-' + key}
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between"
                  />
                }
              >
                <span className="truncate">
                  {lists[key].find((item) => item.id === f[key])?.name ??
                    'Ver todo'}
                </span>
                <ChevronDown />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  {[{ id: '', name: 'Ver todo' }, ...lists[key]].map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => choose(key, item.id)}
                    >
                      {item.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </Field>
        ))}
        <Field orientation="horizontal" className="col-span-full justify-end">
          <Link
            className={buttonVariants({ variant: 'link' })}
            href="/transactions"
          >
            Limpiar
          </Link>
          <Button
            type="submit"
            id="filter-apply"
            data-test-id="filter-apply"
            variant="outline"
          >
            Aplicar filtros
          </Button>
        </Field>
      </FieldGroup>
    </Form>
  );
}
function url(f: Data['filters'], change: Record<string, string>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({
    month: f.month,
    day: f.day,
    kind: f.kind,
    search: f.search,
    account: f.account,
    category: f.category,
    ...change,
  }))
    if (value) query.set(key, value);
  return '/transactions?' + query.toString();
}
export function MovementsPanel({
  data,
  cardActions,
}: {
  data: Data;
  cardActions?: React.ReactNode;
}) {
  const c = useMovements(data);
  const { rows, filters: f, count, totals } = data;
  const accounts = new Map(data.accounts.map((a) => [a.id, a]));
  const categories = new Map(data.categories.map((a) => [a.id, a]));
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Movimientos
        </h1>
        {data.accounts.some((a) => !a.archived) ? (
          <Button
            size="lg"
            id="movement-new"
            data-test-id="movement-new"
            onClick={() => c.open()}
          >
            <Plus />
            Nuevo movimiento
          </Button>
        ) : (
          <Link href="/accounts" className={buttonVariants()}>
            Agregar cuenta
          </Link>
        )}
      </header>
      {cardActions}
      <Filters data={data} key={JSON.stringify(f)} />
      {totals.map(({ currency, income, expense }) => (
        <dl
          key={currency}
          className="grid gap-3 rounded-xl bg-muted/60 p-5 sm:grid-cols-3"
        >
          {(
            [
              ['Ingresos', BigInt(income)],
              ['Gastos', BigInt(expense)],
              ['Balance del período', BigInt(income) - BigInt(expense)],
            ] as const
          ).map(([label, n]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-1 sm:flex-col"
            >
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums wrap-anywhere sm:text-lg">
                {money(n, currency)}
              </dd>
            </div>
          ))}
        </dl>
      ))}
      {!rows.length && (
        <p className="py-10 text-center text-muted-foreground">
          No hay movimientos en esta página. Revisa los filtros o registra uno
          nuevo.
        </p>
      )}
      <div>
        {rows.map((row, index) => {
          const category = categories.get(row.category)!;
          const account = row.card ?? accounts.get(row.account)!;
          const Icon = icons[category.icon];
          const income = row.kind === 'income';
          const title = row.description || category.name;
          return (
            <div key={row.id}>
              {rows[index - 1]?.date !== row.date && (
                <h2 className="border-b pt-5 pb-2 text-sm font-semibold">
                  {new Intl.DateTimeFormat('es-NI', {
                    dateStyle: 'long',
                    timeZone: 'UTC',
                  }).format(new Date(row.date))}
                </h2>
              )}
              <article
                id={'movement-' + row.id}
                data-test-id={'movement-' + row.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]"
              >
                <span
                  className={
                    'flex size-10 items-center justify-center rounded-xl text-white ' +
                    colors[category.color]
                  }
                >
                  <Icon className="size-5" />
                </span>
                <div className="wrap-anywhere">
                  <h3 className="font-medium">{title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {row.description && category.name + ' · '}
                    {account.name}
                  </p>
                </div>
                <div className="col-span-2 col-start-2 row-start-2 tabular-nums wrap-anywhere sm:col-auto sm:row-auto sm:text-right">
                  <strong
                    className={
                      income
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-foreground'
                    }
                  >
                    {income ? '+' : '−'} {money(row.applied, account.currency)}
                  </strong>
                  {row.rate && (
                    <p className="text-xs text-muted-foreground">
                      {money(row.original, row.currency)} · C$ {row.rate} por
                      US$ 1
                    </p>
                  )}
                </div>
                {row.card ? (
                  <Link className="text-sm underline" href="/cards">
                    Ver tarjeta
                  </Link>
                ) : (
                  <div className="col-start-3 row-start-1 flex sm:col-auto sm:row-auto">
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      disabled={accounts.get(row.account)!.archived}
                      id={'edit-' + row.id}
                      data-test-id={'edit-' + row.id}
                      aria-label={'Editar ' + title}
                      onClick={() => c.open(row)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      id={'remove-' + row.id}
                      data-test-id={'remove-' + row.id}
                      aria-label={'Eliminar ' + title}
                      onClick={() => c.open(row, true)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </article>
            </div>
          );
        })}
      </div>
      <nav
        aria-label="Páginas de movimientos"
        className="flex items-center justify-between gap-4 text-sm"
      >
        {f.page > 1 && (
          <Link href={url(f, { page: String(f.page - 1) })}>Anterior</Link>
        )}
        <span>
          {count} {count === 1 ? 'movimiento' : 'movimientos'} · Página {f.page}
        </span>
        {count > f.offset + 25 && (
          <Link href={url(f, { page: String(f.page + 1) })}>Siguiente</Link>
        )}
      </nav>
      <MovementEditor c={c} today={data.today} />
    </div>
  );
}

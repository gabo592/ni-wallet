'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ButtonGroup } from '@/components/ui/button-group';
import {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { DatePicker } from '@/components/ui/date-picker';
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
import { filtersFor, historyHref, type Data } from '../models/schemas';
import { useMovements, useHistoryFilters } from '../hooks/use-movements';
import { MovementEditor } from './movement-editor';

function FilterDrawer({ data }: { data: Data }) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      swipeDirection={mobile ? 'down' : 'right'}
      showSwipeHandle={mobile}
    >
      <DrawerTrigger
        id="movement-filter-toggle"
        data-test-id="movement-filter-toggle"
        render={<Button size="lg" variant="outline" />}
      >
        <SlidersHorizontal aria-hidden />
        Filtros
      </DrawerTrigger>
      <DrawerContent className="data-[swipe-axis=x]:h-dvh data-[swipe-axis=x]:w-full data-[swipe-axis=x]:max-w-md">
        <DrawerHeader className="relative px-12">
          <DrawerTitle>Filtros de movimientos</DrawerTitle>
          <DrawerDescription className="sr-only">
            Aplica los filtros para actualizar el historial.
          </DrawerDescription>
          <DrawerClose
            aria-label="Cerrar filtros"
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-3"
              />
            }
          >
            <X aria-hidden />
          </DrawerClose>
        </DrawerHeader>
        <Filters
          data={data}
          key={JSON.stringify(data.filters)}
          onApply={() => setOpen(false)}
        />
      </DrawerContent>
    </Drawer>
  );
}

function Filters({ data, onApply }: { data: Data; onApply: () => void }) {
  const router = useRouter();
  const { filters: f, choose } = useHistoryFilters(data.filters);
  const { kind } = data.filters;
  const lists = {
    account: data.accounts,
    category: data.categories,
  };
  const names = { account: 'Cuentas', category: 'Categorías' };
  return (
    <form
      action="/transactions"
      id="movement-filters"
      data-test-id="movement-filters"
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        router.push(
          historyHref(filtersFor({ ...f, kind }, data.today), data.today),
          { scroll: false },
        );
        onApply();
      }}
    >
      <FieldGroup className="grid min-h-0 grid-cols-2 gap-3 overflow-y-auto px-4 py-4">
        {(['month', 'day', 'search'] as const).map((key) => (
          <Field
            key={key}
            className={
              key === 'search' ? 'col-span-2 min-w-0 gap-1' : 'min-w-0 gap-1'
            }
          >
            <FieldLabel htmlFor={'filter-' + key}>
              {{ month: 'Mes', day: 'Fecha exacta', search: 'Buscar' }[key]}
            </FieldLabel>
            {key === 'search' ? (
              <Input
                id="filter-search"
                data-test-id="filter-search"
                name={key}
                value={f.search}
                onChange={(event) => choose(key, event.target.value)}
                type="search"
                maxLength={100}
              />
            ) : (
              <DatePicker
                id={'filter-' + key}
                data-test-id={'filter-' + key}
                name={key}
                value={f[key] ?? ''}
                onValueChange={(value) => choose(key, value)}
                monthOnly={key === 'month'}
                max={key === 'month' ? data.today.slice(0, 7) : data.today}
              />
            )}
          </Field>
        ))}
        {(['account', 'category'] as const).map((key) => (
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
      </FieldGroup>
      <DrawerFooter className="border-t pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Field orientation="horizontal" className="justify-between">
          <Link
            className={buttonVariants({ variant: 'link' })}
            href={historyHref(filtersFor({ kind }, data.today), data.today)}
            scroll={false}
            onNavigate={onApply}
          >
            Limpiar
          </Link>
          <Button type="submit" id="filter-apply" data-test-id="filter-apply">
            Aplicar filtros
          </Button>
        </Field>
      </DrawerFooter>
    </form>
  );
}
export function MovementsPanel({
  data,
  cardActions,
}: {
  data: Data;
  cardActions?: React.ReactNode;
}) {
  const router = useRouter();
  const c = useMovements(data);
  const { rows, filters: f, count, totals } = data;
  const tab = f.kind ?? 'all';
  const accounts = new Map(data.accounts.map((a) => [a.id, a]));
  const categories = new Map(data.categories.map((a) => [a.id, a]));
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Movimientos
        </h1>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto">
          <FilterDrawer data={data} />
          <ButtonGroup aria-label="Acciones de movimientos">
            {data.accounts.some((a) => !a.archived) ? (
              <Button
                size="lg"
                id="movement-new"
                data-test-id="movement-new"
                onClick={() => c.open()}
              >
                <Plus aria-hidden />
                Nuevo movimiento
              </Button>
            ) : (
              <Link
                href="/accounts"
                data-slot="button"
                className={buttonVariants({ size: 'lg' })}
              >
                Agregar cuenta
              </Link>
            )}
            {cardActions}
          </ButtonGroup>
        </div>
      </header>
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
      <Tabs
        value={tab}
        onValueChange={(value) => {
          router.push(
            historyHref(
              { ...f, kind: value === 'all' ? undefined : value, page: 1 },
              data.today,
            ),
            { scroll: false },
          );
        }}
      >
        <TabsList
          variant="line"
          aria-label="Tipo de movimiento"
          className="mb-2"
        >
          <TabsTrigger value="all" className="px-3">
            Todos
          </TabsTrigger>
          <TabsTrigger value="income" className="px-3">
            Ingresos
          </TabsTrigger>
          <TabsTrigger value="expense" className="px-3">
            Gastos
          </TabsTrigger>
        </TabsList>
        <TabsContent value={tab} className="space-y-4 text-base">
          {!rows.length && (
            <p className="py-10 text-center text-muted-foreground">
              No hay movimientos en esta página. Revisa los filtros o registra
              uno nuevo.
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
                        {income ? '+' : '−'}{' '}
                        {money(row.applied, account.currency)}
                      </strong>
                      {row.rate && (
                        <p className="text-xs text-muted-foreground">
                          {money(row.original, row.currency)} · C$ {row.rate}{' '}
                          por US$ 1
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
              <Link href={historyHref({ ...f, page: f.page - 1 }, data.today)}>
                Anterior
              </Link>
            )}
            <span>
              {count} {count === 1 ? 'movimiento' : 'movimientos'} · Página{' '}
              {f.page}
            </span>
            {count > f.offset + 25 && (
              <Link href={historyHref({ ...f, page: f.page + 1 }, data.today)}>
                Siguiente
              </Link>
            )}
          </nav>
        </TabsContent>
      </Tabs>
      <MovementEditor c={c} today={data.today} />
    </div>
  );
}

'use client';

import Form from 'next/form';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useBudgets } from '../hooks/use-budgets';
import { budgetAmounts, type BudgetData } from '../models/schemas';

const currencies = [
  { id: 'NIO', name: 'Córdobas (C$)' },
  { id: 'USD', name: 'Dólares (US$)' },
];
const monthFormat = new Intl.DateTimeFormat('es-NI', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function BudgetsPanel({ data }: { data: BudgetData }) {
  const c = useBudgets(data);
  const editing = c.editor?.budget;
  const month = monthFormat.format(new Date(data.month + '-01T00:00:00Z'));

  return (
    <section
      data-test-id="budgets-screen"
      className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5 pb-6 lg:pt-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Presupuestos
        </h1>
        {data.categories.length ? (
          <Button
            size="lg"
            id="budget-new"
            data-test-id="budget-new"
            onClick={() => c.open()}
          >
            <Plus aria-hidden /> Nuevo presupuesto
          </Button>
        ) : (
          <Link href="/categories" className={buttonVariants({ size: 'lg' })}>
            Ver categorías
          </Link>
        )}
      </header>

      <Form action="/budgets" className="flex flex-wrap items-end gap-2">
        <Field className="w-auto min-w-0">
          <FieldLabel htmlFor="budget-month">Mes</FieldLabel>
          <DatePicker
            id="budget-month"
            data-test-id="budget-month"
            name="month"
            monthOnly
            defaultValue={data.month}
            required
          />
        </Field>
        <Button type="submit" variant="outline">
          Ver mes
        </Button>
      </Form>

      {data.budgets.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          {data.categories.length
            ? 'Agrega un presupuesto para fijar un límite de gasto en este mes.'
            : 'Activa una categoría de gasto para crear un presupuesto.'}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.budgets.map((budget) => {
            const amounts = budgetAmounts(budget);
            const key = budget.categoryId + '-' + budget.currency;
            const titleId = 'budget-title-' + key;
            const href =
              '/transactions?' +
              new URLSearchParams({
                month: data.month,
                kind: 'expense',
                category: budget.categoryId,
              });
            return (
              <li key={key} className="min-w-0">
                <Card className="h-full">
                  <CardHeader className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <CardTitle id={titleId} className="wrap-anywhere">
                        {budget.categoryName}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {budget.currency}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        aria-label={
                          'Editar presupuesto de ' +
                          budget.categoryName +
                          ' en ' +
                          budget.currency
                        }
                        data-test-id={'budget-edit-' + key}
                        onClick={() => c.open(budget)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        aria-label={
                          'Eliminar presupuesto de ' +
                          budget.categoryName +
                          ' en ' +
                          budget.currency
                        }
                        data-test-id={'budget-delete-' + key}
                        onClick={() => c.setRemoval(budget)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-3 text-sm">
                      <div>
                        <dt className="text-muted-foreground">Límite</dt>
                        <dd className="font-medium tabular-nums wrap-anywhere">
                          {amounts.limit}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Gastado</dt>
                        <dd className="font-medium tabular-nums wrap-anywhere">
                          {amounts.spent}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">
                          {amounts.exceeded ? 'Excedido por' : 'Restante'}
                        </dt>
                        <dd
                          className={
                            amounts.exceeded
                              ? 'font-semibold text-destructive tabular-nums wrap-anywhere'
                              : 'font-semibold tabular-nums wrap-anywhere'
                          }
                        >
                          {amounts.remaining}
                        </dd>
                      </div>
                    </dl>
                    <progress
                      aria-labelledby={titleId}
                      aria-valuetext={
                        amounts.spent + ' gastados de ' + amounts.limit
                      }
                      value={amounts.progress}
                      max={100}
                      className={
                        'block h-2 w-full overflow-hidden rounded-full bg-muted [&::-webkit-progress-bar]:bg-muted ' +
                        (amounts.exceeded
                          ? '[&::-moz-progress-bar]:bg-destructive [&::-webkit-progress-value]:bg-destructive'
                          : '[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary')
                      }
                    />
                    {data.month <= data.today.slice(0, 7) && (
                      <Link
                        href={href}
                        className="inline-block text-sm text-primary underline-offset-4 hover:underline"
                      >
                        Ver gastos de la categoría
                      </Link>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={c.removal !== null} onOpenChange={c.closeRemoval}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Eliminar presupuesto</DialogTitle>
            <DialogDescription>
              Se eliminará el límite de {c.removal?.categoryName} en{' '}
              {c.removal?.currency} para {month}. Los gastos registrados se
              conservarán.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={c.closeRemoval}
              disabled={c.removing}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={c.confirmRemoval}
              disabled={c.removing}
            >
              {c.removing ? 'Eliminando…' : 'Eliminar presupuesto'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Sheet open={c.editor !== null} onOpenChange={c.close}>
        <SheetContent className="overflow-y-auto" showCloseButton={!c.pending}>
          <SheetHeader>
            <SheetTitle>
              {editing ? 'Editar presupuesto' : 'Nuevo presupuesto'}
            </SheetTitle>
            <SheetDescription>
              {editing
                ? editing.categoryName + ' · ' + editing.currency + ' · '
                : ''}
              {month}. Los campos con * son obligatorios.
            </SheetDescription>
          </SheetHeader>
          <form
            id="budget-form"
            data-test-id="budget-form"
            onSubmit={c.submit}
            noValidate
            className="flex flex-col gap-5 p-4"
          >
            <FieldGroup>
              {!editing &&
                (['categoryId', 'currency'] as const).map((name) => {
                  const choices =
                    name === 'currency' ? currencies : data.categories;
                  const id = 'budget-' + name;
                  return (
                    <Controller
                      key={name}
                      control={c.form.control}
                      name={name}
                      render={({ field, fieldState }) => (
                        <Field>
                          <FieldLabel htmlFor={id}>
                            {name === 'currency' ? 'Moneda' : 'Categoría'} *
                          </FieldLabel>
                          <Select
                            items={choices.map((option) => ({
                              value: option.id,
                              label: option.name,
                            }))}
                            value={field.value || null}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger
                              id={id}
                              data-test-id={id}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              aria-required="true"
                              aria-invalid={fieldState.invalid}
                              aria-describedby={
                                fieldState.error ? id + '-error' : undefined
                              }
                              disabled={c.pending}
                              className="w-full"
                            >
                              <SelectValue placeholder="Seleccionar" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {choices.map((option) => (
                                  <SelectItem key={option.id} value={option.id}>
                                    {option.name}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                          <FieldError
                            id={id + '-error'}
                            errors={[fieldState.error]}
                          />
                        </Field>
                      )}
                    />
                  );
                })}
              <Controller
                control={c.form.control}
                name="limit"
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="budget-limit">
                      Límite mensual *
                    </FieldLabel>
                    <Input
                      {...field}
                      id="budget-limit"
                      data-test-id="budget-limit"
                      inputMode="decimal"
                      aria-required="true"
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.error ? 'budget-limit-error' : undefined
                      }
                      disabled={c.pending}
                    />
                    <FieldError
                      id="budget-limit-error"
                      errors={[fieldState.error]}
                    />
                  </Field>
                )}
              />
            </FieldGroup>
            <SheetFooter className="p-0">
              <Field orientation="horizontal" className="justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={c.close}
                  disabled={c.pending}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  data-test-id="budget-save"
                  disabled={c.pending}
                >
                  {c.pending ? 'Guardando…' : 'Guardar presupuesto'}
                </Button>
              </Field>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </section>
  );
}

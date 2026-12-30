'use client';
import { Controller } from 'react-hook-form';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  Field,
  FieldLabel,
  FieldError,
  FieldGroup,
} from '@/components/ui/field';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { money } from '@/lib/money';
import type { useMovements } from '../hooks/use-movements';

type Controls = ReturnType<typeof useMovements>;
export function MovementEditor({ c, today }: { c: Controls; today: string }) {
  const {
    editor,
    values: v,
    selected,
    choices,
    options,
    form,
    pending,
    preview,
    cross,
    confirm,
    update,
  } = c;
  if (!editor) return null;
  const { row, remove } = editor;
  const labels = {
    kind: 'Tipo',
    account: 'Cuenta',
    currency: 'Moneda',
    original: 'Monto',
    category: 'Categoría',
    date: 'Fecha',
    description: 'Descripción',
    rate: 'C$ por US$ 1',
    applied:
      (v.kind === 'expense' ? 'Débito' : 'Crédito') + ' en ' + v.denomination,
  };
  const menus = {
    account: choices.map((a) => ({
      id: a.id,
      name: a.name + ' · ' + a.currency,
    })),
    category: options,
  };
  const buttons = {
    kind: [
      ['expense', 'Gasto'],
      ['income', 'Ingreso'],
    ],
    currency: [
      ['NIO', 'C$'],
      ['USD', 'US$'],
    ],
  };
  const title = remove
    ? 'Eliminar movimiento'
    : row
      ? 'Editar movimiento'
      : 'Nuevo movimiento';
  return (
    <Sheet open onOpenChange={c.close}>
      <SheetContent
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        showCloseButton={!pending}
      >
        <SheetHeader className="p-6 pb-0">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {remove
              ? 'Se actualizará el saldo de la cuenta. Esta acción no se puede deshacer.'
              : 'Los campos con * son obligatorios.'}
          </SheetDescription>
        </SheetHeader>
        <form
          id="movement-form"
          data-test-id="movement-form"
          noValidate
          onSubmit={c.submit}
          className="flex flex-1 flex-col gap-5"
        >
          {remove ? (
            <p className="px-6 wrap-anywhere">
              {selected!.name} · {money(row!.applied, v.denomination)} ·{' '}
              {v.date}
            </p>
          ) : (
            <FieldGroup className="gap-4 px-6">
              {(
                [
                  'kind',
                  'account',
                  'category',
                  'date',
                  'currency',
                  'original',
                  'rate',
                  'applied',
                  'description',
                ] as const
              ).map((key) => {
                const fx = key === 'rate' || key === 'applied';
                if (fx && !cross) return null;
                const required =
                  key !== 'description' &&
                  (!fx || (key === 'applied') === (v.source === 'effective'));
                const id = 'movement-' + key;
                return (
                  <Controller
                    key={key}
                    name={key}
                    control={form.control}
                    render={({ field, fieldState }) => {
                      const props = {
                        id,
                        'data-test-id': id,
                        'aria-required': required,
                        'aria-invalid': fieldState.invalid,
                        'aria-describedby': fieldState.error
                          ? id + '-error'
                          : undefined,
                      };
                      return (
                        <Field
                          data-invalid={fieldState.invalid}
                          className="gap-1.5"
                        >
                          <FieldLabel id={id + '-label'} htmlFor={id}>
                            {labels[key]}
                            {required ? ' *' : ''}
                          </FieldLabel>
                          {key === 'kind' || key === 'currency' ? (
                            <div
                              id={id}
                              data-test-id={id}
                              role="group"
                              aria-labelledby={id + '-label'}
                              className="grid grid-cols-2 gap-2"
                            >
                              {buttons[key].map(([value, label]) => (
                                <Button
                                  key={value}
                                  type="button"
                                  id={id + '-' + value}
                                  data-test-id={id + '-' + value}
                                  disabled={pending}
                                  variant={
                                    value === field.value
                                      ? 'default'
                                      : 'outline'
                                  }
                                  aria-pressed={value === field.value}
                                  onClick={() => update(key, value)}
                                >
                                  {label}
                                </Button>
                              ))}
                            </div>
                          ) : key === 'account' || key === 'category' ? (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full justify-between"
                                  />
                                }
                                {...props}
                                disabled={pending}
                                onBlur={field.onBlur}
                                ref={field.ref}
                              >
                                <span className="truncate">
                                  {menus[key].find((a) => a.id === field.value)
                                    ?.name ?? 'Seleccionar'}
                                </span>
                                <ChevronDown />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuGroup>
                                  {menus[key].map((item) => (
                                    <DropdownMenuItem
                                      key={item.id}
                                      onClick={() => update(key, item.id)}
                                    >
                                      {item.name}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuGroup>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          ) : key === 'date' ? (
                            <DatePicker
                              {...props}
                              name={field.name}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              disabled={pending}
                              max={today}
                              value={field.value}
                              onValueChange={(value) => update(key, value)}
                            />
                          ) : (
                            <Input
                              {...field}
                              {...props}
                              disabled={pending}
                              inputMode={
                                key === 'description' ? undefined : 'decimal'
                              }
                              value={
                                key === 'rate' && v.source === 'manual'
                                  ? field.value
                                  : fx
                                    ? preview[key]
                                    : field.value
                              }
                              onChange={(event) =>
                                update(key, event.target.value)
                              }
                            />
                          )}
                          <FieldError
                            id={id + '-error'}
                            errors={[fieldState.error]}
                          />
                          {key === 'account' && selected && (
                            <p className="text-sm text-muted-foreground">
                              Disponible{' '}
                              {money(
                                BigInt(selected.balance),
                                selected.currency,
                              )}
                            </p>
                          )}
                          {key === 'rate' && (
                            <div
                              className="text-sm text-muted-foreground"
                              role="status"
                            >
                              {c.loading ? (
                                'Consultando al BCN…'
                              ) : v.reference ? (
                                <span>
                                  BCN · C$ {v.reference}{' '}
                                  <Button
                                    type="button"
                                    variant="link"
                                    id="movement-official"
                                    data-test-id="movement-official"
                                    disabled={pending}
                                    onClick={c.useReference}
                                  >
                                    Usar tasa oficial
                                  </Button>
                                </span>
                              ) : (
                                'Sin referencia del BCN. Ingresa la tasa o el importe real.'
                              )}
                            </div>
                          )}
                        </Field>
                      );
                    }}
                  />
                );
              })}
              <p className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
                Saldo después del cambio{' '}
                <strong className="tabular-nums">
                  {money(c.after, v.denomination)}
                </strong>
              </p>
              {confirm && (
                <p role="status">
                  Confirma los nuevos importes y la fecha antes de guardar.
                </p>
              )}
            </FieldGroup>
          )}
          <SheetFooter className="p-6">
            <Field orientation="horizontal">
              <Button
                id="movement-cancel"
                data-test-id="movement-cancel"
                type="button"
                variant="outline"
                disabled={pending}
                onClick={c.close}
              >
                Cancelar
              </Button>
              <Button
                id="movement-submit"
                data-test-id="movement-submit"
                type="submit"
                className="flex-1"
                variant={remove ? 'destructive' : 'default'}
                disabled={pending || (c.loading && v.source === 'bcn')}
              >
                {pending
                  ? 'Guardando…'
                  : remove
                    ? 'Eliminar'
                    : confirm
                      ? 'Confirmar cambios'
                      : 'Guardar'}
              </Button>
            </Field>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

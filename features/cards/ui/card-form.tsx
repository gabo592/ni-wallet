'use client';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  FieldGroup,
  Field,
  FieldLabel,
  FieldError,
} from '@/components/ui/field';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetHeader,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import type { useCards } from '../hooks/use-cards';
import { brands, type Workspace } from '../models/schemas';
const titles = {
  card: 'Nueva tarjeta',
  edit: 'Editar tarjeta',
  purchase: 'Registrar compra',
  payment: 'Pagar tarjeta',
};
const labels = {
  brand: 'Marca',
  nextCutoff: 'Fecha de referencia del corte',
  nextPayment: 'Fecha de referencia del pago',
  previousNio: 'Deuda del corte anterior en córdobas',
  previousUsd: 'Deuda del corte anterior en dólares',
  reportedNio: 'Saldo actual total en córdobas',
  reportedUsd: 'Saldo actual total en dólares',
  lastFour: 'Últimos 4 dígitos (opcional)',
  name: 'Nombre o apodo',
  currency: 'Moneda del límite',
  limit: 'Límite compartido',
  card: 'Tarjeta',
  origin: 'Cuenta de origen',
  category: 'Categoría',
  originalCurrency: 'Moneda de compra',
  postedCurrency: 'Moneda de la deuda',
  date: 'Fecha',
  original: 'Importe original',
  posted: 'Importe aplicado',
  description: 'Descripción',
};
export function CardForm({
  data,
  controller: c,
}: {
  data: Workspace;
  controller: ReturnType<typeof useCards>;
}) {
  const { values: v } = c;
  const currencies = [
    { id: 'NIO', name: 'Córdobas' },
    { id: 'USD', name: 'Dólares' },
  ];
  const choices = {
    brand: Object.entries(brands).map(([id, name]) => ({ id, name })),
    card: c.active,
    origin: c.accounts,
    category: data.categories,
    currency: currencies,
    originalCurrency: currencies,
    postedCurrency: currencies,
  };
  const fields: (keyof typeof labels)[] =
    v.kind === 'card' || v.kind === 'edit'
      ? [
          'name',
          'brand',
          'lastFour',
          'currency',
          'limit',
          'nextCutoff',
          'nextPayment',
          'reportedNio',
          'reportedUsd',
          'previousNio',
          'previousUsd',
        ]
      : [
          ...(v.kind !== 'purchase' ? (['origin'] as const) : []),
          'card',
          ...(v.kind === 'purchase'
            ? (['category', 'originalCurrency'] as const)
            : []),
          'postedCurrency',
          'original',
          ...(c.cross ? (['posted'] as const) : []),
          'date',
          'description',
        ];
  return (
    <Sheet open={c.editing} onOpenChange={c.close}>
      <SheetContent className="overflow-y-auto" showCloseButton={!c.pending}>
        <SheetHeader>
          <SheetTitle>{v.kind && titles[v.kind]}</SheetTitle>
          <SheetDescription>
            Los campos con * son obligatorios.{' '}
            {(v.kind === 'card' || v.kind === 'edit') &&
              'El día de cada fecha se repite mensualmente. Si el mes es más corto, se usa su último día. En saldo actual total, ingresa el consumo desde el último corte más la deuda que aún debes. En deuda del corte anterior, ingresa solo el importe pendiente de ese corte. Los importes informados se muestran como referencia.'}
          </SheetDescription>
        </SheetHeader>
        <form
          onSubmit={c.submit}
          noValidate
          className="flex flex-col gap-5 p-4"
        >
          <FieldGroup>
            {fields.map((key) => (
              <Controller
                key={key}
                name={key}
                control={c.form.control}
                render={({ field, fieldState }) => {
                  const id = 'card-field-' + key;
                  const required = ![
                    'description',
                    'lastFour',
                    'nextCutoff',
                    'nextPayment',
                    'reportedNio',
                    'reportedUsd',
                    'previousNio',
                    'previousUsd',
                  ].includes(key);
                  const props = {
                    id,
                    'data-test-id': id,
                    'aria-required': required,
                    'aria-invalid': fieldState.invalid,
                    'aria-describedby': fieldState.error
                      ? id + '-error'
                      : undefined,
                    disabled: c.pending,
                    name: field.name,
                    ref: field.ref,
                    value: field.value,
                    onBlur: field.onBlur,
                    onChange: (e: { target: { value: string } }) =>
                      c.update(key, e.target.value),
                  };
                  return (
                    <Field>
                      <FieldLabel htmlFor={id}>
                        {labels[key]}
                        {key === 'original'
                          ? ' · ' + v.originalCurrency
                          : key === 'posted'
                            ? ' · ' + v.postedCurrency
                            : ''}
                        {required ? ' *' : ''}
                      </FieldLabel>
                      {key in choices ? (
                        <Select
                          items={choices[key as keyof typeof choices].map(
                            (a) => ({ value: a.id, label: a.name }),
                          )}
                          value={field.value || null}
                          onValueChange={(value) => {
                            c.update(key, value);
                          }}
                        >
                          <SelectTrigger
                            id={id}
                            data-test-id={id}
                            aria-required={required}
                            aria-invalid={fieldState.invalid}
                            aria-describedby={props['aria-describedby']}
                            disabled={c.pending}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          >
                            <SelectValue placeholder="Seleccionar" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {choices[key as keyof typeof choices].map((a) => (
                                <SelectItem key={a.id} value={a.id}>
                                  {a.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      ) : key === 'date' ||
                        key === 'nextCutoff' ||
                        key === 'nextPayment' ? (
                        <DatePicker
                          id={id}
                          data-test-id={id}
                          aria-required={required}
                          aria-invalid={fieldState.invalid}
                          aria-describedby={props['aria-describedby']}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          name={field.name}
                          value={field.value}
                          disabled={c.pending}
                          max={key === 'date' ? data.today : undefined}
                          onValueChange={(value) => c.update(key, value)}
                        />
                      ) : (
                        <Input
                          {...props}
                          maxLength={key === 'lastFour' ? 4 : undefined}
                          autoComplete={key === 'lastFour' ? 'off' : undefined}
                          inputMode={
                            key === 'lastFour'
                              ? 'numeric'
                              : [
                                    'limit',
                                    'posted',
                                    'original',
                                    'reportedNio',
                                    'reportedUsd',
                                    'previousNio',
                                    'previousUsd',
                                  ].includes(key)
                                ? 'decimal'
                                : undefined
                          }
                        />
                      )}
                      <FieldError
                        id={id + '-error'}
                        errors={[fieldState.error]}
                      />
                    </Field>
                  );
                }}
              />
            ))}
          </FieldGroup>
          {c.overLimit && (
            <p role="status">
              La compra supera el disponible estimado. Comprueba el importe con
              tu emisor.
            </p>
          )}
          <SheetFooter>
            <Field orientation="horizontal">
              <Button
                type="button"
                variant="outline"
                disabled={c.pending}
                onClick={c.close}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                id="save-card-operation"
                data-test-id="save-card-operation"
                disabled={c.pending}
              >
                {c.pending ? 'Guardando…' : 'Guardar'}
              </Button>
            </Field>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

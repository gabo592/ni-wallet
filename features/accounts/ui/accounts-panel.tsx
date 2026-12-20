'use client';

import {
  Archive,
  ArchiveRestore,
  Banknote,
  Coins,
  Eye,
  EyeOff,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from '@/components/ui/field';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetHeader,
  SheetFooter,
} from '@/components/ui/sheet';
import { useAccounts } from '../hooks/use-accounts';
import type { AccountData, Account } from '../models/types';
import { Constants } from '@/lib/supabase/types';

const kinds = {
  cash: 'Efectivo',
  bank: 'Banco',
  savings: 'Ahorros',
  digital: 'Billetera digital',
};
const icons = {
  wallet: Wallet,
  bank: Landmark,
  piggy: PiggyBank,
  phone: Smartphone,
  coins: Coins,
};
const iconLabels = {
  wallet: 'Cartera',
  bank: 'Edificio',
  piggy: 'Alcancía',
  phone: 'Teléfono',
  coins: 'Monedas',
};
const colors = {
  green: 'bg-emerald-600',
  blue: 'bg-blue-600',
  purple: 'bg-violet-600',
  orange: 'bg-orange-600',
  pink: 'bg-pink-600',
};
const colorLabels = {
  green: 'Verde',
  blue: 'Azul',
  purple: 'Violeta',
  orange: 'Naranja',
  pink: 'Rosa',
};
const choices = {
  kind: kinds,
  currency: { NIO: 'Córdobas (C$)', USD: 'Dólares (US$)' },
  icon: iconLabels,
  color: colorLabels,
};
const labels = {
  kind: 'Tipo de cuenta',
  currency: 'Moneda',
  icon: 'Icono',
  color: 'Color',
};
const currencies = Constants.public.Enums.account_currency;
type Controls = ReturnType<typeof useAccounts>;

function AccountRow({
  account,
  controls,
}: {
  account: Account;
  controls: Controls;
}) {
  const Icon = icons[account.icon];
  const ArchiveIcon = account.archived ? ArchiveRestore : Archive;
  return (
    <li
      id={'account-' + account.id}
      data-test-id={'account-' + account.id}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-5"
    >
      <span
        className={
          colors[account.color] +
          ' flex size-10 items-center justify-center rounded-xl text-white'
        }
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <div>
        <h3 className="font-medium wrap-anywhere">{account.name}</h3>
        <p className="text-sm text-muted-foreground">
          {kinds[account.kind]} · {account.currency}
        </p>
      </div>
      <p className="col-span-2 col-start-2 row-start-2 font-semibold tabular-nums wrap-anywhere sm:col-auto sm:row-auto">
        {controls.display(BigInt(account.balance_cents), account.currency)}
      </p>
      <div className="col-start-3 row-start-1 flex sm:col-auto sm:row-auto">
        <Button
          id={'edit-' + account.id}
          data-test-id={'edit-' + account.id}
          variant="ghost"
          size="icon-lg"
          aria-label={'Editar ' + account.name}
          onClick={() => controls.edit(account)}
        >
          <Pencil />
        </Button>
        <Button
          id={'archive-' + account.id}
          data-test-id={'archive-' + account.id}
          variant="ghost"
          size="icon-lg"
          aria-label={
            (account.archived ? 'Restaurar ' : 'Archivar ') + account.name
          }
          onClick={() => controls.archive(account)}
        >
          <ArchiveIcon />
        </Button>
      </div>
    </li>
  );
}

function Editor({ controls }: { controls: Controls }) {
  const { editor, form, close, submit, pending } = controls;
  const archive = editor?.action === 'archive';
  const create = editor?.action === 'create';
  const verb = archive
    ? editor.account.archived
      ? 'Restaurar'
      : 'Archivar'
    : create
      ? 'Crear'
      : 'Editar';
  return (
    <Sheet open={!!editor} onOpenChange={close}>
      <SheetContent
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        showCloseButton={!pending}
      >
        <SheetHeader className="gap-2 p-6">
          <SheetTitle>{verb} cuenta</SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {archive
              ? editor.account.name +
                (editor.account.archived
                  ? ' volverá a incluirse en tus saldos.'
                  : ' dejará de contar en tus saldos. Podrás restaurarla cuando quieras.')
              : create
                ? 'La moneda y el saldo inicial no se podrán editar. * Campo obligatorio.'
                : 'Personaliza tu cuenta. * Campo obligatorio.'}
          </SheetDescription>
        </SheetHeader>
        <form
          id="account-form"
          data-test-id="account-form"
          onSubmit={submit}
          noValidate
          className="flex flex-1 flex-col gap-6"
        >
          {!archive && (
            <FieldGroup className="px-6">
              {(
                ['name', 'kind', 'currency', 'amount', 'icon', 'color'] as const
              ).map((key) => {
                if (!create && (key === 'amount' || key === 'currency'))
                  return null;
                const id = 'account-' + key;
                if (key === 'name' || key === 'amount')
                  return (
                    <Controller
                      key={key}
                      name={key}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor={id}>
                            {key === 'name' ? 'Nombre' : 'Saldo inicial'} *
                          </FieldLabel>
                          <Input
                            {...field}
                            id={id}
                            data-test-id={id}
                            disabled={pending}
                            inputMode={key === 'amount' ? 'decimal' : 'text'}
                            placeholder={
                              key === 'name' ? 'Ej. Mi billetera' : '0.00'
                            }
                            aria-required
                            aria-invalid={fieldState.invalid}
                            aria-describedby={
                              fieldState.error ? id + '-error' : undefined
                            }
                          />
                          <FieldError
                            id={id + '-error'}
                            errors={[fieldState.error]}
                          />
                        </Field>
                      )}
                    />
                  );
                return (
                  <Controller
                    key={key}
                    name={key}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldSet disabled={pending} className="gap-1">
                          <FieldLegend variant="label">
                            {labels[key]}
                          </FieldLegend>
                          <div
                            role="group"
                            aria-label={labels[key]}
                            className={
                              key === 'kind' || key === 'currency'
                                ? 'grid grid-cols-2 gap-2'
                                : 'flex flex-wrap gap-2'
                            }
                          >
                            {Object.entries(choices[key]).map(
                              ([value, label]) => {
                                const Icon = icons[value as Account['icon']];
                                const selected = field.value === value;
                                return (
                                  <Button
                                    key={value}
                                    type="button"
                                    id={id + '-' + value}
                                    data-test-id={id + '-' + value}
                                    aria-label={label}
                                    aria-pressed={selected}
                                    variant={selected ? 'secondary' : 'outline'}
                                    className={
                                      selected ? 'ring-2 ring-primary' : ''
                                    }
                                    size={
                                      key === 'icon' || key === 'color'
                                        ? 'icon-lg'
                                        : 'lg'
                                    }
                                    onClick={() => field.onChange(value)}
                                  >
                                    {key === 'icon' ? (
                                      <Icon />
                                    ) : key === 'color' ? (
                                      <span
                                        className={
                                          'size-5 rounded-full ' +
                                          colors[value as Account['color']]
                                        }
                                      />
                                    ) : (
                                      label
                                    )}
                                  </Button>
                                );
                              },
                            )}
                          </div>
                        </FieldSet>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                );
              })}
            </FieldGroup>
          )}
          <SheetFooter className="p-6">
            <Field orientation="horizontal">
              <Button
                id="account-cancel"
                data-test-id="account-cancel"
                type="button"
                variant="outline"
                onClick={close}
                disabled={pending}
              >
                Cancelar
              </Button>
              <Button
                id="account-submit"
                data-test-id="account-submit"
                className="flex-1"
                type="submit"
                disabled={pending}
              >
                {pending
                  ? 'Guardando…'
                  : archive
                    ? verb
                    : create
                      ? 'Crear cuenta'
                      : 'Guardar cambios'}
              </Button>
            </Field>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function AccountsPanel(data: AccountData) {
  const controls = useAccounts(data);
  const { active, archived, hidden, toggle, create, balances, display } =
    controls;
  const Visibility = hidden ? Eye : EyeOff;
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Cuentas
        </h1>
        <Button
          id="account-new"
          data-test-id="account-new"
          size="lg"
          onClick={create}
        >
          <Plus data-icon="inline-start" />
          Nueva cuenta
        </Button>
      </div>
      <Card className="gap-4 bg-primary/5">
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Saldo de cuentas activas</h2>
            <Button
              variant="ghost"
              size="icon-lg"
              id="balance-visibility"
              data-test-id="balance-visibility"
              aria-label={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
              onClick={toggle}
            >
              <Visibility />
            </Button>
          </div>
          <dl className="grid gap-5 sm:grid-cols-2">
            {currencies.map((code) => (
              <div key={code}>
                <dt className="text-sm text-muted-foreground">
                  {code === 'NIO' ? 'Córdobas' : 'Dólares'}
                </dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums wrap-anywhere lg:text-3xl">
                  {display(balances[code], code)}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      {(
        [
          ['Activas', active],
          ['Archivadas', archived],
        ] as const
      ).map(([title, rows]) =>
        title === 'Archivadas' && !rows.length ? null : (
          <section key={title}>
            <h2 className="border-b pb-3 text-lg font-semibold">
              {title}{' '}
              <span className="text-sm font-normal text-muted-foreground">
                ({rows.length})
              </span>
            </h2>
            {rows.length ? (
              <ul className="divide-y">
                {rows.map((account) => (
                  <AccountRow
                    key={account.id}
                    account={account}
                    controls={controls}
                  />
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <Banknote className="mb-2 size-8 text-muted-foreground" />
                <p className="font-medium">No tienes cuentas activas</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Agrega tu efectivo, una cuenta bancaria o una billetera
                  digital para ver tus saldos.
                </p>
              </div>
            )}
          </section>
        ),
      )}
      <Editor controls={controls} />
    </div>
  );
}

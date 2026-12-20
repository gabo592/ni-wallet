'use client';

import { Archive, ArchiveRestore, Tag, Pencil, Plus } from 'lucide-react';
import { icons, colors } from '@/components/common/category-styles';
import { Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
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
import { useCategories } from '../hooks/use-categories';
import type { CategoryData, Category } from '../models/types';

const kinds = { expense: 'Gasto', income: 'Ingreso' };
const iconLabels = {
  food: 'Cubiertos',
  car: 'Auto',
  home: 'Casa',
  health: 'Corazón',
  fun: 'Cine',
  salary: 'Billete',
  gift: 'Regalo',
  sales: 'Bolsa',
  tag: 'Etiqueta',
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
  icon: iconLabels,
  color: colorLabels,
};
const labels = {
  kind: 'Tipo de categoría',

  icon: 'Icono',
  color: 'Color',
};
type Controls = ReturnType<typeof useCategories>;

function CategoryRow({
  category,
  controls,
}: {
  category: Category;
  controls: Controls;
}) {
  const Icon = icons[category.icon];
  const ArchiveIcon = category.archived ? ArchiveRestore : Archive;
  return (
    <li
      id={'category-' + category.id}
      data-test-id={'category-' + category.id}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 sm:gap-x-5"
    >
      <span
        className={
          colors[category.color] +
          ' flex size-10 items-center justify-center rounded-xl text-white'
        }
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <div>
        <h3 className="font-medium wrap-anywhere">{category.name}</h3>
        {category.archived && (
          <p className="text-sm text-muted-foreground">
            {kinds[category.kind]}
          </p>
        )}
      </div>
      <div className="col-start-3 row-start-1 flex sm:col-auto sm:row-auto">
        <Button
          id={'edit-' + category.id}
          data-test-id={'edit-' + category.id}
          variant="ghost"
          size="icon-lg"
          aria-label={'Editar ' + category.name}
          onClick={() => controls.edit(category)}
        >
          <Pencil />
        </Button>
        <Button
          id={'archive-' + category.id}
          data-test-id={'archive-' + category.id}
          variant="ghost"
          size="icon-lg"
          aria-label={
            (category.archived ? 'Restaurar ' : 'Archivar ') + category.name
          }
          onClick={() => controls.archive(category)}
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
    ? editor.category.archived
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
          <SheetTitle>{verb} categoría</SheetTitle>
          <SheetDescription className="wrap-anywhere">
            {archive
              ? editor.category.name +
                (editor.category.archived
                  ? ' volverá a estar disponible.'
                  : ' se ocultará de la lista activa. Podrás restaurarla cuando quieras.')
              : create
                ? 'El tipo no se podrá cambiar. * Campo obligatorio.'
                : 'Personaliza tu categoría. * Campo obligatorio.'}
          </SheetDescription>
        </SheetHeader>
        <form
          id="category-form"
          data-test-id="category-form"
          onSubmit={submit}
          noValidate
          className="flex flex-1 flex-col gap-6"
        >
          {!archive && (
            <FieldGroup className="px-6">
              {(['name', 'kind', 'icon', 'color'] as const).map((key) => {
                if (!create && key === 'kind') return null;
                const id = 'category-' + key;
                if (key === 'name')
                  return (
                    <Controller
                      key={key}
                      name={key}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor={id}>Nombre *</FieldLabel>
                          <Input
                            {...field}
                            id={id}
                            data-test-id={id}
                            disabled={pending}
                            placeholder="Ej. Mascotas"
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
                              key === 'kind'
                                ? 'grid grid-cols-2 gap-2'
                                : 'flex flex-wrap gap-2'
                            }
                          >
                            {Object.entries(choices[key]).map(
                              ([value, label]) => {
                                const Icon = icons[value as Category['icon']];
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
                                          colors[value as Category['color']]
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
                id="category-cancel"
                data-test-id="category-cancel"
                type="button"
                variant="outline"
                onClick={close}
                disabled={pending}
              >
                Cancelar
              </Button>
              <Button
                id="category-submit"
                data-test-id="category-submit"
                className="flex-1"
                type="submit"
                disabled={pending}
              >
                {pending
                  ? 'Guardando…'
                  : archive
                    ? verb
                    : create
                      ? 'Crear categoría'
                      : 'Guardar cambios'}
              </Button>
            </Field>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function CategoriesPanel(data: CategoryData) {
  const controls = useCategories(data);
  const { active, archived, create } = controls;
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Categorías
        </h1>
        <Button
          id="category-new"
          data-test-id="category-new"
          size="lg"
          onClick={create}
        >
          <Plus data-icon="inline-start" />
          Nueva categoría
        </Button>
      </div>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-x-12">
        {(
          [
            ['Gastos', active.filter((row) => row.kind === 'expense')],
            ['Ingresos', active.filter((row) => row.kind === 'income')],
            ['Archivadas', archived],
          ] as const
        ).map(([title, rows]) =>
          title === 'Archivadas' && !rows.length ? null : (
            <section
              key={title}
              className="min-w-0"
              id={'categories-' + title}
              data-test-id={'categories-' + title}
            >
              <h2 className="border-b pb-3 text-lg font-semibold">
                {title}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  ({rows.length})
                </span>
              </h2>
              {rows.length ? (
                <ul className="divide-y">
                  {rows.map((category) => (
                    <CategoryRow
                      key={category.id}
                      category={category}
                      controls={controls}
                    />
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Tag className="size-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No hay categorías activas de {title.toLowerCase()}.
                  </p>
                </div>
              )}
            </section>
          ),
        )}
      </div>
      <Editor controls={controls} />
    </div>
  );
}

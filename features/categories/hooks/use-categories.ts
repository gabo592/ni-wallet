'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { saveCategory } from '../server/actions';
import { formSchema } from '../models/schemas';

import type {
  Category,
  CategoryForm,
  CategoryData,
  CategoryCommand,
} from '../models/types';

type Editor =
  | { action: 'create'; id: string }
  | { action: 'edit' | 'archive'; category: Category };
const feedback = { id: 'category-feedback', testId: 'category-feedback' };
export function useCategories({ categories }: CategoryData) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const form = useForm<CategoryForm>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
  });
  const pending = form.formState.isSubmitting;
  function open(next: Editor) {
    const category = next.action === 'create' ? null : next.category;
    form.reset({
      name: category?.name ?? '',
      kind: category?.kind ?? 'expense',
      color: category?.color ?? 'green',
      icon: category?.icon ?? 'tag',
    });
    setEditor(next);
  }
  const submit = useGuardedSubmit(
    form.handleSubmit(async (values) => {
      if (!editor) return;
      let command: CategoryCommand;
      switch (editor.action) {
        case 'archive':
          command = {
            action: 'archive',
            id: editor.category.id,
            archived: !editor.category.archived,
          };
          break;
        case 'create':
          command = { ...values, ...editor };
          break;
        case 'edit': {
          const { name, color, icon } = values;
          command = {
            action: 'edit',
            id: editor.category.id,
            name,

            color,
            icon,
          };
          break;
        }
      }
      try {
        const result = await saveCategory(command);
        if (!result.ok) {
          for (const [key, messages] of Object.entries(result.errors ?? {})) {
            form.setError(key as keyof CategoryForm, { message: messages[0] });
          }
          toast.error(result.message, feedback);
          return;
        }
        setEditor(null);
        toast.success(
          command.action === 'archive'
            ? command.archived
              ? 'Categoría archivada.'
              : 'Categoría restaurada.'
            : 'Categoría guardada.',
          feedback,
        );
      } catch {
        toast.error('No se pudo conectar. Inténtalo de nuevo.', feedback);
      }
    }),
  );
  return {
    editor,
    form,
    submit,
    pending,

    close: () => {
      if (!pending) setEditor(null);
    },
    create: () => open({ action: 'create', id: crypto.randomUUID() }),
    edit: (category: Category) => open({ action: 'edit', category }),
    archive: (category: Category) => open({ action: 'archive', category }),
    active: categories.filter((a) => !a.archived),
    archived: categories.filter((a) => a.archived),
  };
}

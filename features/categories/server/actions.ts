'use server';
import { revalidatePath } from 'next/cache';
import { flattenError } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { commandSchema } from '../models/schemas';
import type { CategoryCommand, CategoryResult } from '../models/types';

export async function saveCategory(
  input: CategoryCommand,
): Promise<CategoryResult> {
  const parsed = commandSchema.safeParse(input);
  if (!parsed.success) {
    const errors = flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      message: 'Revisa los datos de la categoría.',
      errors: 'name' in errors ? { name: errors.name } : {},
    };
  }
  const command = parsed.data;
  const failure = {
    ok: false,
    message: 'No se pudo guardar la categoría. Inténtalo de nuevo.',
  } as const;
  try {
    const user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
      };
    const db = await createClient();
    const table = db.from('categories');
    const { error } =
      command.action === 'create'
        ? await table.insert({
            id: command.id,
            name: command.name,
            kind: command.kind,
            icon: command.icon,
            color: command.color,
          })
        : await table
            .update(
              command.action === 'archive'
                ? { archived: command.archived }
                : {
                    name: command.name,
                    icon: command.icon,
                    color: command.color,
                  },
            )
            .eq('user_id', user.id)
            .eq('id', command.id)
            .select('id')
            .single();
    if (error?.code === '23505') {
      const message =
        'Ya existe una categoría con ese nombre para este tipo. Revisa también las archivadas.';
      return { ok: false, message, errors: { name: [message] } };
    }
    if (error) return failure;
  } catch {
    return failure;
  }
  revalidatePath('/categories');
  revalidatePath('/budgets');
  return { ok: true };
}

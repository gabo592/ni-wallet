'use server';
import { revalidatePath } from 'next/cache';
import { flattenError } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { commandSchema } from '../models/schemas';
import { parseCents } from '../models/money';
import type { AccountCommand, AccountResult } from '../models/types';

export async function saveAccount(
  input: AccountCommand,
): Promise<AccountResult> {
  const parsed = commandSchema.safeParse(input);
  if (!parsed.success) {
    const errors = flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      message: 'Revisa los datos de la cuenta.',
      errors: Object.fromEntries(
        Object.entries(errors).filter(([key]) =>
          ['name', 'amount', 'kind', 'color', 'icon', 'currency'].includes(key),
        ),
      ),
    };
  }
  const command = parsed.data;
  const failure = {
    ok: false,
    message: 'No se pudo guardar la cuenta. Inténtalo de nuevo.',
  } as const;
  try {
    const user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
      };
    const db = await createClient();
    const table = db.from('accounts');
    if (command.action === 'create') {
      const { id, amount, currency, name, kind, color, icon } = command;
      const { error } = await table.insert({
        id,
        currency,
        name,
        kind,
        color,
        icon,
        opening_cents: parseCents(amount),
      });
      if (error) return failure;
    } else {
      const changes =
        command.action === 'archive'
          ? { archived: command.archived }
          : {
              name: command.name,
              kind: command.kind,
              color: command.color,
              icon: command.icon,
            };
      const { error } = await table
        .update(changes)
        .eq('user_id', user.id)
        .eq('id', command.id)
        .select('id')
        .single();
      if (error) return failure;
    }
  } catch {
    return failure;
  }
  revalidatePath('/accounts');
  return { ok: true };
}

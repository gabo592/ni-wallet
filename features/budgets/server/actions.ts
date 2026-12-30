'use server';

import { revalidatePath } from 'next/cache';
import { flattenError } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { parseCents } from '@/lib/money';
import { budgetCommand, budgetKey, type BudgetResult } from '../models/schemas';

export async function saveBudget(input: unknown): Promise<BudgetResult> {
  const parsed = budgetCommand.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: 'Revisa los datos del presupuesto.',
      errors: flattenError(parsed.error).fieldErrors,
    };

  const failure = {
    ok: false,
    message: 'No se pudo guardar el presupuesto. Inténtalo de nuevo.',
  } as const;
  const { categoryId, currency, month, limit, mode } = parsed.data;
  const key = { category_id: categoryId, month: month + '-01', currency };
  const limit_cents = parseCents(limit);

  try {
    const user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
      };
    const db = await createClient();
    const table = db.from('monthly_budgets');
    if (mode === 'create') {
      const { error } = await table.insert({ ...key, limit_cents });
      if (error?.code === '23505')
        return {
          ok: false,
          message:
            'Ya existe un presupuesto para esta categoría, mes y moneda. Puedes editar su límite.',
        };
      if (error) return failure;
    } else {
      const { data, error } = await table
        .update({ limit_cents })
        .eq('user_id', user.id)
        .match(key)
        .select('category_id')
        .maybeSingle();
      if (error) return failure;
      if (!data)
        return { ok: false, message: 'El presupuesto ya no está disponible.' };
    }
  } catch {
    return failure;
  }

  revalidatePath('/budgets');
  return { ok: true };
}

export async function deleteBudget(input: unknown): Promise<BudgetResult> {
  const parsed = budgetKey.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: 'El presupuesto ya no está disponible.' };
  const failure = {
    ok: false,
    message: 'No se pudo eliminar el presupuesto. Inténtalo de nuevo.',
  } as const;

  try {
    const user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
      };
    const db = await createClient();
    const { categoryId, month, currency } = parsed.data;
    const { data, error } = await db
      .from('monthly_budgets')
      .delete()
      .eq('user_id', user.id)
      .match({ category_id: categoryId, month: month + '-01', currency })
      .select('category_id')
      .maybeSingle();
    if (error) return failure;
    if (!data)
      return { ok: false, message: 'El presupuesto ya no está disponible.' };
  } catch {
    return failure;
  }

  revalidatePath('/budgets');
  return { ok: true };
}

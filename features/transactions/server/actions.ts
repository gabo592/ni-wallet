'use server';
import { revalidatePath } from 'next/cache';
import { z, flattenError } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { parseCents } from '@/lib/money';
import { fetchOfficialRate, storeOfficialRate } from './bcn';
import {
  formSchema,
  commandSchema,
  conversion,
  type Command,
  type Result,
} from '../models/schemas';

export async function lookupRate(date: string) {
  try {
    if (
      !z.iso.date().safeParse(date).success ||
      date < '2012-01-01' ||
      date > new Date().toISOString().slice(0, 10) ||
      !(await getCurrentUser())
    )
      return null;
    const db = await createClient();
    const { data } = await db
      .from('exchange_rates')
      .select('rate_text')
      .eq('rate_date', date)
      .maybeSingle();
    if (data?.rate_text) return data.rate_text;
    const rate = await fetchOfficialRate(date);
    await storeOfficialRate(date, rate).catch(() => undefined);
    return rate;
  } catch {
    return null;
  }
}

export async function saveMovement(input: Command): Promise<Result> {
  const parsed = commandSchema.safeParse(input);
  if (!parsed.success) {
    const fields = formSchema.safeParse(input);
    return {
      ok: false,
      message: 'Revisa los datos del movimiento.',
      errors: flattenError(fields.error!).fieldErrors,
    };
  }
  const value = parsed.data;
  const failure = {
    ok: false,
    message:
      'No se pudo guardar el movimiento. Revisa los datos e inténtalo de nuevo.',
  } as const;
  try {
    if (!(await getCurrentUser()))
      return {
        ok: false,
        message: 'Tu sesión expiró. Vuelve a iniciar sesión.',
      };
    const db = await createClient();
    let payload;
    if ('delete' in value) payload = { delete: true };
    else {
      const { rate, applied } = conversion(value);
      const cross = value.currency !== value.denomination;
      if (cross && value.source === 'bcn' && value.reference !== rate)
        return failure;
      payload = {
        account: value.account,
        kind: value.kind,
        category: value.category,
        date: value.date,
        currency: value.currency,
        description: value.description,
        original: parseCents(value.original),
        applied: parseCents(applied),
        rate: rate || null,
        source: cross ? value.source : null,
        reference: value.reference || null,
      };
    }
    const { error } = await db.rpc('save_transaction', {
      p_id: value.id,
      p_revision: value.revision,
      p_data: payload,
    });
    if (error) {
      switch (error.code) {
        case 'PT402':
          return {
            ok: false,
            message:
              'Saldo insuficiente. El cambio dejaría un saldo diario negativo.',
          };
        case 'PT409':
        case '23505':
          return {
            ok: false,
            message: 'El movimiento ya cambió. Actualiza la página.',
          };
        case 'PT400':
          return { ok: false, message: 'No puedes registrar fechas futuras.' };
        case 'PT422':
          return {
            ok: false,
            message: 'Revisa la cuenta y la categoría seleccionadas.',
          };
        default:
          return failure;
      }
    }
  } catch {
    return failure;
  }
  revalidatePath('/transactions');
  revalidatePath('/accounts');
  revalidatePath('/budgets');
  return { ok: true };
}

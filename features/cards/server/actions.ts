'use server';
import { revalidatePath } from 'next/cache';
import { flattenError, z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { parseCents } from '@/lib/money';
import { schema } from '../models/schemas';
type Result =
  | { ok: true }
  | {
      ok: false;
      message: string;
      errors?: Record<string, string[] | undefined>;
    };
export async function saveOperation(input: unknown): Promise<Result> {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: 'Revisa los campos.',
      errors: flattenError(parsed.error).fieldErrors,
    };
  try {
    if (!(await getCurrentUser()))
      return { ok: false, message: 'Vuelve a iniciar sesión.' };
    const db = await createClient();
    const v = parsed.data;
    let error;
    if (v.kind === 'card' || v.kind === 'edit') {
      const details = {
        name: v.name,
        brand: v.brand,
        last_four: v.lastFour || null,
        currency: v.currency,
        limit_cents: parseCents(v.limit),
        next_cutoff: v.nextCutoff || null,
        next_payment: v.nextPayment || null,
        previous_nio_cents: v.previousNio ? parseCents(v.previousNio) : null,
        previous_usd_cents: v.previousUsd ? parseCents(v.previousUsd) : null,
        reported_nio_cents: v.reportedNio ? parseCents(v.reportedNio) : null,
        reported_usd_cents: v.reportedUsd ? parseCents(v.reportedUsd) : null,
      };
      if (v.kind === 'edit') {
        const result = await db
          .from('credit_cards')
          .update(details)
          .eq('id', v.id)
          .select('id')
          .maybeSingle();
        if (!result.error && !result.data)
          return { ok: false, message: 'La tarjeta ya no está disponible.' };
        error = result.error;
      } else
        ({ error } = await db
          .from('credit_cards')
          .insert({ ...details, id: v.id }));
    } else {
      ({ error } = await db.rpc('post_card_operation', {
        entry: {
          ...v,
          original: parseCents(v.original),
          posted: parseCents(v.posted),
        },
      }));
    }
    if (error) {
      switch (error.code) {
        case 'PT409':
          return {
            ok: false,
            message: 'Restaura la tarjeta antes de registrar otra operación.',
          };
        case 'PT402':
          return {
            ok: false,
            message: 'El saldo de la cuenta es insuficiente.',
          };
        case 'PT422':
          return {
            ok: false,
            message: 'El pago supera la deuda en esa moneda.',
          };
        case '23505':
          return {
            ok: false,
            message: 'La operación ya se registró. Actualiza el historial.',
          };
        default:
          return {
            ok: false,
            message:
              'No se pudo registrar. Revisa la fecha, las cuentas y los importes.',
          };
      }
    }
    revalidatePath('/cards/[cardId]', 'page');
    for (const path of ['/cards', '/accounts', '/transactions', '/budgets'])
      revalidatePath(path);
    return { ok: true };
  } catch {
    return { ok: false, message: 'No se pudo conectar. Inténtalo de nuevo.' };
  }
}

export async function setCardDeleted(
  id: string,
  deleted: boolean,
): Promise<Result> {
  const input = z
    .object({ id: z.uuid(), deleted: z.boolean() })
    .safeParse({ id, deleted });
  if (!input.success)
    return { ok: false, message: 'La tarjeta ya no está disponible.' };
  try {
    if (!(await getCurrentUser()))
      return { ok: false, message: 'Vuelve a iniciar sesión.' };
    const db = await createClient();
    const { data, error } = await db.rpc('set_card_deleted', {
      card_id: input.data.id,
      deleted: input.data.deleted,
    });
    if (error || !data)
      return { ok: false, message: 'No se pudo actualizar la tarjeta.' };
    revalidatePath('/cards');
    revalidatePath('/transactions');
    return { ok: true };
  } catch {
    return { ok: false, message: 'No se pudo conectar. Inténtalo de nuevo.' };
  }
}

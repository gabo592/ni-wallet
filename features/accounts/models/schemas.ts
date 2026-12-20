import { z } from 'zod';
import { Constants } from '@/lib/supabase/types';

const enums = Constants.public.Enums;
export const currency = z.enum(enums.account_currency);
const details = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la cuenta.')
    .max(60, 'Usa hasta 60 caracteres.'),
  kind: z.enum(enums.account_kind),
  icon: z.enum(enums.account_icon),
  color: z.enum(enums.account_color),
});
export const formSchema = details.extend({
  currency,
  amount: z
    .string()
    .trim()
    .regex(
      /^\d{1,12}([.,]\d{1,2})?$/,
      'Usa hasta 12 enteros y 2 decimales, sin signo ni separador de miles.',
    ),
});
const id = z.uuid();
export const accountBalancesSchema = z.array(
  details.extend({
    id,
    currency,
    archived: z.boolean(),
    balance_cents: z.string().regex(/^\d+$/),
  }),
);
export const commandSchema = z.discriminatedUnion('action', [
  formSchema.extend({ action: z.literal('create'), id }),
  details.extend({ action: z.literal('edit'), id }),
  z.object({ action: z.literal('archive'), id, archived: z.boolean() }),
]);

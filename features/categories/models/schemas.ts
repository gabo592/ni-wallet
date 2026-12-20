import { z } from 'zod';
import { Constants } from '@/lib/supabase/types';

const enums = Constants.public.Enums;
export const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la categoría.')
    .max(60, 'Usa hasta 60 caracteres.'),
  kind: z.enum(enums.category_kind),
  icon: z.enum(enums.category_icon),
  color: z.enum(enums.category_color),
});
const id = z.uuid();
export const commandSchema = z.discriminatedUnion('action', [
  formSchema.extend({ action: z.literal('create'), id }),
  formSchema.omit({ kind: true }).extend({ action: z.literal('edit'), id }),
  z.object({ action: z.literal('archive'), id, archived: z.boolean() }),
]);

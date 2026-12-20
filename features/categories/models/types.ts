import type { z } from 'zod';
import type { Tables } from '@/lib/supabase/types';
import type { formSchema, commandSchema } from './schemas';
export type Category = Pick<
  Tables<'categories'>,
  'id' | 'name' | 'kind' | 'icon' | 'color' | 'archived'
>;
export type CategoryData = { categories: Category[] };
export type CategoryForm = z.infer<typeof formSchema>;
export type CategoryCommand = z.infer<typeof commandSchema>;
export type CategoryResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      errors?: Partial<Record<keyof CategoryForm, string[]>>;
    };

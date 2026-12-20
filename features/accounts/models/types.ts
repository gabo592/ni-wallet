import type { z } from 'zod';
import type { Tables, Enums } from '@/lib/supabase/types';
import type { formSchema, commandSchema } from './schemas';
export type Account = Pick<
  Tables<'accounts'>,
  | 'id'
  | 'name'
  | 'kind'
  | 'icon'
  | 'color'
  | 'currency'
  | 'opening_cents'
  | 'archived'
>;
export type Currency = Enums<'account_currency'>;
export type AccountData = { accounts: Account[]; defaultCurrency: Currency };
export type AccountForm = z.infer<typeof formSchema>;
export type AccountCommand = z.infer<typeof commandSchema>;
export type AccountResult =
  | { ok: true }
  | {
      ok: false;
      message: string;
      errors?: Partial<Record<keyof AccountForm, string[]>>;
    };

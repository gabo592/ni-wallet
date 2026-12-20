'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { saveAccount } from '../server/actions';
import { formSchema } from '../models/schemas';
import { money } from '@/lib/money';
import { totals } from '../models/money';
import type {
  Account,
  AccountForm,
  AccountData,
  AccountCommand,
  Currency,
} from '../models/types';

type Editor =
  | { action: 'create'; id: string }
  | { action: 'edit' | 'archive'; account: Account };
const feedback = { id: 'account-feedback', testId: 'account-feedback' };
export function useAccounts({ accounts, defaultCurrency }: AccountData) {
  const [hidden, setHidden] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const form = useForm<AccountForm>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
  });
  const pending = form.formState.isSubmitting;
  function open(next: Editor) {
    const account = next.action === 'create' ? null : next.account;
    form.reset({
      name: account?.name ?? '',
      kind: account?.kind ?? 'cash',
      color: account?.color ?? 'green',
      icon: account?.icon ?? 'wallet',
      currency: account?.currency ?? defaultCurrency,
      amount: '0.00',
    });
    setEditor(next);
  }
  const submit = useGuardedSubmit(
    form.handleSubmit(async (values) => {
      if (!editor) return;
      let command: AccountCommand;
      switch (editor.action) {
        case 'archive':
          command = {
            action: 'archive',
            id: editor.account.id,
            archived: !editor.account.archived,
          };
          break;
        case 'create':
          command = { ...values, ...editor };
          break;
        case 'edit': {
          const { name, kind, color, icon } = values;
          command = {
            action: 'edit',
            id: editor.account.id,
            name,
            kind,
            color,
            icon,
          };
          break;
        }
      }
      try {
        const result = await saveAccount(command);
        if (!result.ok) {
          for (const [key, messages] of Object.entries(result.errors ?? {})) {
            form.setError(key as keyof AccountForm, { message: messages[0] });
          }
          toast.error(result.message, feedback);
          return;
        }
        setEditor(null);
        toast.success(
          command.action === 'archive'
            ? command.archived
              ? 'Cuenta archivada.'
              : 'Cuenta restaurada.'
            : 'Cuenta guardada.',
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
    hidden,
    toggle: () => setHidden(!hidden),
    close: () => {
      if (!pending) setEditor(null);
    },
    create: () => open({ action: 'create', id: crypto.randomUUID() }),
    edit: (account: Account) => open({ action: 'edit', account }),
    archive: (account: Account) => open({ action: 'archive', account }),
    active: accounts.filter((a) => !a.archived),
    archived: accounts.filter((a) => a.archived),
    balances: totals(accounts),
    display: (amount: number | bigint, currency: Currency) =>
      hidden ? '••••••' : money(amount, currency),
  };
}

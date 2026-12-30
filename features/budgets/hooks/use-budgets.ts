'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { decimal } from '@/lib/money';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import {
  budgetCommand,
  type BudgetCommand,
  type BudgetData,
  type MonthlyBudget,
} from '../models/schemas';
import { deleteBudget, saveBudget } from '../server/actions';

const removalFeedback = { id: 'budget-delete', testId: 'budget-delete' };
const feedback = { id: 'budget-save', testId: 'budget-save' };

export function useBudgets(data: BudgetData) {
  const [editor, setEditor] = useState<{ budget?: MonthlyBudget } | null>(null);
  const [removal, setRemoval] = useState<MonthlyBudget | null>(null);
  const [removing, setRemoving] = useState(false);
  const form = useForm<BudgetCommand>({ resolver: zodResolver(budgetCommand) });
  const pending = form.formState.isSubmitting;

  function open(budget?: MonthlyBudget) {
    form.reset({
      mode: budget ? 'edit' : 'create',
      month: data.month,
      categoryId: budget?.categoryId ?? '',
      currency: budget?.currency ?? data.defaultCurrency,
      limit: budget ? decimal(BigInt(budget.limitCents)) : '',
    });
    setEditor({ budget });
  }

  function close() {
    if (!pending) setEditor(null);
  }

  const submit = useGuardedSubmit(
    form.handleSubmit(async (command) => {
      try {
        const result = await saveBudget(command);
        if (result.ok) {
          setEditor(null);
          toast.success('Presupuesto guardado.', feedback);
          return;
        }
        for (const [field, messages] of Object.entries(result.errors ?? {})) {
          form.setError(field as keyof BudgetCommand, { message: messages[0] });
        }
        toast.error(result.message, feedback);
      } catch {
        toast.error('No se pudo conectar. Inténtalo de nuevo.', feedback);
      }
    }),
  );

  function closeRemoval() {
    if (!removing) setRemoval(null);
  }

  const confirmRemoval = useGuardedSubmit(async () => {
    if (!removal) return;
    setRemoving(true);
    try {
      const result = await deleteBudget({
        month: data.month,
        categoryId: removal.categoryId,
        currency: removal.currency,
      });
      if (result.ok) {
        setRemoval(null);
        toast.success('Presupuesto eliminado.', removalFeedback);
      } else {
        toast.error(result.message, removalFeedback);
      }
    } catch {
      toast.error('No se pudo conectar. Inténtalo de nuevo.', removalFeedback);
    } finally {
      setRemoving(false);
    }
  });

  return {
    editor,
    open,
    close,
    form,
    pending,
    submit,
    removal,
    setRemoval,
    removing,
    closeRemoval,
    confirmRemoval,
  };
}

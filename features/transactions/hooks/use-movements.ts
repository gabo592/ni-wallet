'use client';
import { useState, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import { decimal, parseCents } from '@/lib/money';
import {
  formSchema,
  conversion,
  type Data,
  type Draft,
  type Row,
} from '../models/schemas';
import { lookupRate, saveMovement } from '../server/actions';

const feedback = { id: 'movement-feedback', testId: 'movement-feedback' };
type Editor = { row?: Row; remove: boolean };
export function useMovements(data: Data) {
  const { accounts, categories, today } = data;
  const [editor, setEditor] = useState<Editor | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const request = useRef(0);
  const form = useForm<Draft>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur',
  });
  const { control, setValue, getValues, reset } = form;
  const values = useWatch({ control }) as Draft;
  const pending = form.formState.isSubmitting;
  const selected = accounts.find((a) => a.id === values.account);
  const choices = accounts.filter(
    (a) => !a.archived && (!editor?.row || a.currency === values.denomination),
  );
  const options = categories.filter(
    (c) =>
      c.kind === values.kind && (!c.archived || c.id === editor?.row?.category),
  );
  const cross = values.currency !== values.denomination;
  const preview = conversion(values);
  const change =
    BigInt(
      /^\d{1,12}([.,]\d{1,2})?$/.test(preview.applied)
        ? parseCents(preview.applied)
        : 0,
    ) * (values.kind === 'expense' ? BigInt(-1) : BigInt(1));
  const previous = editor?.row;
  const before = selected ? BigInt(selected.balance) : BigInt(0);
  const after =
    before +
    change -
    (previous && previous.account === values.account
      ? BigInt(previous.applied) *
        (previous.kind === 'expense' ? BigInt(-1) : BigInt(1))
      : BigInt(0));

  function open(row?: Row, remove = false) {
    request.current++;
    const account = row
      ? accounts.find((a) => a.id === row.account)
      : accounts.find((a) => !a.archived);
    const denomination = account?.currency ?? 'NIO';
    reset({
      id: row?.id ?? crypto.randomUUID(),
      revision: row?.revision ?? 0,
      kind: row?.kind ?? 'expense',
      account: account?.id ?? '',
      category: row?.category ?? '',
      date: row?.date ?? today,
      description: row?.description ?? '',
      currency: row?.currency ?? denomination,
      denomination,
      original: row ? decimal(row.original) : '',
      applied: row ? decimal(row.applied) : '',
      source: row?.source ?? 'bcn',
      rate: row?.rate ?? '',
      reference: row?.reference ?? '',
    });
    setEditor({ row, remove });
    setConfirm(false);
    setLoading(false);
  }
  function close() {
    if (pending) return;
    request.current++;
    setEditor(null);
  }

  async function quote() {
    const ticket = ++request.current;
    const { date, source, currency, denomination } = getValues();
    setValue('reference', '');
    if (source === 'bcn') setValue('rate', '');
    if (currency === denomination || !date || date > today) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const reference = await lookupRate(date).catch(() => null);
    if (ticket !== request.current) return;
    setLoading(false);
    if (reference) {
      setValue('reference', reference);
      if (getValues('source') === 'bcn')
        setValue('rate', reference, { shouldValidate: true });
    }
  }
  function update(key: keyof Draft, value: string) {
    if ((key === 'kind' || key === 'currency') && values[key] === value) return;
    setConfirm(false);
    setValue(key, value, { shouldDirty: true, shouldValidate: true });
    switch (key) {
      case 'kind':
        setValue('category', '');
        break;
      case 'account': {
        const next = accounts.find((a) => a.id === value)!;
        if (next.currency === values.denomination) break;
        setValue('denomination', next.currency);
        setValue('currency', next.currency);
        setValue('source', 'bcn');
        setValue('applied', '');
        void quote();
        break;
      }
      case 'currency':
        setValue('source', 'bcn');
        setValue('applied', '');
        void quote();
        break;
      case 'date':
        void quote();
        break;
      case 'rate':
        setValue('source', 'manual');
        form.clearErrors('applied');
        break;
      case 'applied':
        setValue('source', 'effective');
        form.clearErrors('rate');
        break;
    }
  }
  function useReference() {
    update('rate', values.reference);
    setValue('source', 'bcn');
    form.clearErrors('rate');
  }
  const submit = useGuardedSubmit(
    form.handleSubmit(async (draft) => {
      if (!editor) return;
      const { remove, row } = editor;
      if (
        row &&
        !remove &&
        !confirm &&
        (row.account !== draft.account ||
          row.date !== draft.date ||
          row.kind !== draft.kind ||
          row.currency !== draft.currency ||
          row.original !== parseCents(draft.original) ||
          row.applied !== parseCents(preview.applied) ||
          row.rate !== (preview.rate || null))
      ) {
        setConfirm(true);
        return;
      }
      try {
        const result = await saveMovement(
          remove
            ? { id: draft.id, revision: draft.revision, delete: true }
            : draft,
        );
        if (!result.ok) {
          for (const [key, messages] of Object.entries(result.errors ?? {}))
            form.setError(key as keyof Draft, { message: messages[0] });
          toast.error(result.message, feedback);
          return;
        }
        setEditor(null);
        toast.success(
          remove ? 'Movimiento eliminado.' : 'Movimiento guardado.',
          feedback,
        );
      } catch {
        toast.error('No se pudo conectar. Inténtalo de nuevo.', feedback);
      }
    }),
  );
  return {
    editor,
    open,
    close,
    form,
    pending,
    loading,
    values,
    selected,
    choices,
    options,
    cross,
    preview,
    after,
    update,
    useReference,
    submit,
    confirm,
  };
}
export function useHistoryFilters(initial: Data['filters']) {
  const { month, day, kind, account, category, search } = initial;
  const [filters, setFilters] = useState<Record<string, string | undefined>>({
    month,
    day,
    kind,
    account,
    category,
    search,
  });
  function choose(key: string, value: string) {
    const next = { ...filters, [key]: value };
    if (key === 'month') next.day = '';
    if (key === 'day' && value) next.month = value.slice(0, 7);
    setFilters(next);
  }
  return { filters, choose };
}

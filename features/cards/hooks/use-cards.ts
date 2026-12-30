'use client';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useGuardedSubmit } from '@/hooks/use-guarded-submit';
import {
  available,
  schema,
  type Command,
  type Workspace,
} from '../models/schemas';
import { decimal, parseCents } from '@/lib/money';
import { saveOperation, setCardDeleted } from '../server/actions';

type Kind = Command['kind'];
type Draft = {
  id: string;
  kind: Kind;
  brand: string;
  nextCutoff: string;
  nextPayment: string;
  previousNio: string;
  previousUsd: string;
  reportedNio: string;
  reportedUsd: string;
  lastFour: string;
  name: string;
  currency: string;
  limit: string;
  origin: string;
  card: string;
  category: string;
  original: string;
  posted: string;
  originalCurrency: string;
  postedCurrency: string;
  date: string;
  description: string;
};
const feedback = { id: 'card-operation', testId: 'card-operation' };
export function useCards(data: Workspace, reference: string | null) {
  const [rate, setRate] = useState(reference ?? '');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusPending, setStatusPending] = useState(false);
  const detail = data.cards.find((card) => card.id === detailId);
  const active = data.cards.filter((card) => !card.deleted_at);
  const deleted = data.cards.filter((card) => card.deleted_at);
  const setStatus = useGuardedSubmit(async () => {
    if (!detail) return;
    setStatusPending(true);
    const removing = !detail.deleted_at;
    try {
      const result = await setCardDeleted(detail.id, removing);
      if (result.ok) {
        setDetailId(null);
        setDeleting(false);
        toast.success(
          removing ? 'Tarjeta eliminada.' : 'Tarjeta restaurada.',
          feedback,
        );
      } else toast.error(result.message, feedback);
    } catch {
      toast.error('No se pudo conectar. Inténtalo de nuevo.', feedback);
    } finally {
      setStatusPending(false);
    }
  });
  const [editing, setEditing] = useState(false);
  const accounts = data.accounts.filter((a) => !a.archived);
  const form = useForm<Draft>({ mode: 'onSubmit' });
  const values = useWatch({ control: form.control });
  const pending = form.formState.isSubmitting;
  function showDetail(id: string | null) {
    if (statusPending) return;
    setDeleting(false);
    setDetailId(id);
  }
  function open(kind: Kind, cardId?: string) {
    const origin = accounts[0];
    const card = active.find((c) => c.id === cardId) ?? active[0];
    showDetail(null);
    const originalCurrency =
      kind === 'purchase' ? 'NIO' : (origin?.currency ?? 'NIO');
    const existing = kind === 'edit' ? card : undefined;
    form.reset({
      kind,
      id: existing?.id ?? crypto.randomUUID(),
      name: existing?.name ?? '',
      brand: existing?.brand ?? '',
      lastFour: existing?.last_four ?? '',
      currency: existing?.currency ?? 'USD',
      limit: existing ? decimal(existing.limit_cents) : '',
      nextCutoff: existing?.next_cutoff ?? '',
      nextPayment: existing?.next_payment ?? '',
      previousNio:
        existing?.previous_nio_cents == null
          ? ''
          : decimal(existing.previous_nio_cents),
      previousUsd:
        existing?.previous_usd_cents == null
          ? ''
          : decimal(existing.previous_usd_cents),
      reportedNio:
        existing?.reported_nio_cents == null
          ? ''
          : decimal(existing.reported_nio_cents),
      reportedUsd:
        existing?.reported_usd_cents == null
          ? ''
          : decimal(existing.reported_usd_cents),
      card: card?.id ?? '',
      origin: origin?.id ?? '',
      category: data.categories[0]?.id ?? '',
      original: '',
      posted: '',
      originalCurrency,
      postedCurrency: originalCurrency,
      date: data.today,
      description: '',
    });
    setEditing(true);
  }
  function update(key: keyof Draft, input: string | null) {
    const value = input ?? '';
    form.setValue(key, value);
    form.clearErrors(key);
    if (value && key === 'origin') {
      const account = accounts.find((a) => a.id === value);
      if (account) form.setValue('originalCurrency', account.currency);
    }
  }
  const cross = values.originalCurrency !== values.postedCurrency;
  const card = data.cards.find((c) => c.id === values.card);
  let overLimit = false;
  const charge = cross ? values.posted : values.original;
  if (
    card &&
    values.kind === 'purchase' &&
    charge &&
    /^\d{1,12}([.,]\d{1,2})?$/.test(charge)
  ) {
    const key = values.postedCurrency === 'USD' ? 'usd' : 'nio';
    const remaining = available(
      {
        ...card,
        [key]: String(BigInt(card[key]) + BigInt(parseCents(charge))),
      },
      rate,
    );
    overLimit = remaining !== null && remaining < BigInt(0);
  }
  const submit = useGuardedSubmit(
    form.handleSubmit(async (draft) => {
      const parsed = schema.safeParse({
        ...draft,
        posted: cross ? draft.posted : draft.original,
      });
      if (!parsed.success) {
        for (const issue of parsed.error.issues)
          form.setError(issue.path[0] as keyof Draft, {
            message: issue.message,
          });
        return;
      }
      try {
        const result = await saveOperation(parsed.data);
        if (result.ok) {
          setEditing(false);
          toast.success('Guardado.', feedback);
        } else {
          for (const [key, messages] of Object.entries(result.errors ?? {}))
            form.setError(key as keyof Draft, { message: messages?.[0] });
          toast.error(result.message, feedback);
        }
      } catch {
        toast.error('No se pudo conectar. Inténtalo de nuevo.', feedback);
      }
    }),
  );
  return {
    detail,
    active,
    deleted,
    showDetail,
    deleting,
    setDeleting,
    statusPending,
    setStatus,
    form,
    values,
    pending,
    editing,
    open,
    close: () => {
      if (!pending) setEditing(false);
    },
    submit,
    update,
    accounts,
    cross,
    overLimit,
    rate,
    setRate,
  };
}

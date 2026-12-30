import { z } from 'zod';
import { nextMonthlyDate } from './schemas';

export type HistoryParams = Record<string, string | string[] | undefined>;
export const historyPageSize = 25;

const date = z.iso.date();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

function moveMonth(value: string, offset: number) {
  const day = new Date(value + '-01T00:00:00Z');
  day.setUTCMonth(day.getUTCMonth() + offset);
  return day.toISOString().slice(0, 7);
}

export function historyWindow(
  params: HistoryParams,
  today: string,
  cutoff: string | null,
) {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .catch(1)
    .parse(typeof params.page === 'string' ? params.page : undefined);

  if (params.view === 'statements') {
    const view = 'statements' as const;
    if (!cutoff) return { view, page, cycle: null };
    const latest = nextMonthlyDate(cutoff, today)!.slice(0, 7);
    const selected = month.safeParse(params.cycle);
    const closingMonth =
      selected.success && selected.data <= latest && selected.data >= '0001-02'
        ? selected.data
        : latest;
    const previous = moveMonth(closingMonth, -1);
    const start = nextMonthlyDate(cutoff, previous + '-01')!;
    const close = nextMonthlyDate(cutoff, closingMonth + '-01')!;
    return {
      view,
      page,
      cycle: {
        month: closingMonth,
        previous: previous >= '0001-02' ? previous : null,
        next: closingMonth < latest ? moveMonth(closingMonth, 1) : null,
        start,
        close,
        end: close > today ? today : close,
        open: close > today,
      },
    };
  }

  const view = 'purchases' as const;
  const monthStart = today.slice(0, 7) + '-01';
  if (params.period === 'custom') {
    const from = date.safeParse(params.from);
    const to = date.safeParse(params.to);
    if (
      from.success &&
      to.success &&
      from.data <= to.data &&
      to.data <= today
    ) {
      return {
        view,
        page,
        period: 'custom' as const,
        start: from.data,
        end: to.data,
        invalid: false,
      };
    }
    return {
      view,
      page,
      period: 'custom' as const,
      start: monthStart,
      end: today,
      invalid: true,
    };
  }
  const requested = date.safeParse(params.anchor);
  const anchor =
    requested.success &&
    requested.data >= '0001-01-08' &&
    requested.data <= today
      ? requested.data
      : today;
  if (params.period === 'week') {
    const monday = new Date(anchor + 'T00:00:00Z');
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const dateAt = (days: number) => {
      const day = new Date(monday);
      day.setUTCDate(day.getUTCDate() + days);
      return day.toISOString().slice(0, 10);
    };
    const sunday = dateAt(6);
    const nextMonday = dateAt(7);
    return {
      view,
      page,
      period: 'week' as const,
      start: dateAt(0),
      end: sunday > today ? today : sunday,
      previous: dateAt(-1) >= '0001-01-08' ? dateAt(-1) : null,
      next: nextMonday <= today ? nextMonday : null,
      invalid: false,
    };
  }
  const selectedMonth = anchor.slice(0, 7);
  const nextMonth = moveMonth(selectedMonth, 1) + '-01';
  const finalDay = new Date(nextMonth + 'T00:00:00Z');
  finalDay.setUTCDate(0);
  return {
    view,
    page,
    period: 'month' as const,
    start: selectedMonth + '-01',
    end:
      selectedMonth === today.slice(0, 7)
        ? today
        : finalDay.toISOString().slice(0, 10),
    previous:
      selectedMonth > '0001-01' ? moveMonth(selectedMonth, -1) + '-08' : null,
    next: nextMonth <= today ? nextMonth : null,
    invalid: false,
  };
}

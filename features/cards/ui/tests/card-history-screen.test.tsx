import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCardHistory } from '../../server/card-history';
import { historyWindow, type HistoryParams } from '../../models/card-history';
import { CardHistoryScreen } from '../card-history-screen';

vi.mock('../../server/card-history', () => ({ getCardHistory: vi.fn() }));

const card = { id: 'card', name: 'Viajes', next_cutoff: '2026-12-06' };
const today = '2027-01-07';
const purchase = {
  id: 'purchase',
  kind: 'purchase',
  description: 'Supermercado',
  operation_date: '2027-01-06',
  original_currency: 'NIO',
  posted_currency: 'USD',
  original_cents: 3650,
  posted_cents: 100,
} as const;
const payment = {
  ...purchase,
  id: 'payment',
  kind: 'payment',
  description: '',
  original_currency: 'USD',
  original_cents: 100,
} as const;
type Result = Awaited<ReturnType<typeof getCardHistory>>;

async function show(params: HistoryParams, options: Partial<Result> = {}) {
  vi.mocked(getCardHistory).mockResolvedValue({
    today,
    card,
    window: historyWindow(params, today, card.next_cutoff),
    rows: [],
    count: 0,
    ...options,
  });
  render(
    await CardHistoryScreen({
      params: Promise.resolve({ cardId: card.id }),
      searchParams: Promise.resolve(params),
    }),
  );
}

describe('CardHistoryScreen', () => {
  it('marks the current week and hides navigation to future weeks', async () => {
    await show({ period: 'week' });
    expect(screen.getByRole('link', { name: 'Esta semana' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.queryByRole('link', { name: 'Semana siguiente' })).toBeNull();
  });

  it('omits the cycle from the recovery link when no cutoff is configured', async () => {
    const params = { view: 'statements', page: '2' };
    await show(params, { window: historyWindow(params, today, null) });
    expect(
      screen.getByRole('link', { name: 'Primera página' }),
    ).toHaveAttribute('href', '/cards/card?view=statements&page=1');
  });

  it('offers month-specific navigation from an earlier month', async () => {
    await show({ anchor: '2026-12-15' });
    expect(screen.getByRole('link', { name: 'Mes siguiente' })).toHaveAttribute(
      'href',
      '/cards/card?period=month&anchor=2027-01-01',
    );
  });

  beforeEach(() => vi.mocked(getCardHistory).mockReset());

  it('shows currency-specific amounts and preserves filters when paging', async () => {
    const params = {
      period: 'custom',
      from: '2027-01-01',
      to: today,
      page: '2',
    };
    await show(params, {
      rows: [purchase, { ...purchase, id: 'unnamed', description: '' }],
      count: 65,
    });
    expect(getCardHistory).toHaveBeenCalledWith(card.id, params);
    expect(
      screen.getByRole('link', { name: 'Historial de compras' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Desde')).toHaveValue(params.from);
    expect(screen.getByLabelText('Hasta')).toHaveValue(params.to);
    const purchases = within(
      screen.getByRole('region', { name: 'Compras del período' }),
    );
    expect(purchases.getAllByRole('listitem')).toHaveLength(2);
    expect(purchases.getByText('Supermercado')).toBeVisible();
    expect(purchases.getByText('Compra')).toBeVisible();
    expect(purchases.getAllByText('US$ 1.00')).toHaveLength(2);
    expect(purchases.getAllByText(/Original.*36.50/)).toHaveLength(2);
    expect(
      purchases.getAllByText(/ene/).find((node) => node.tagName === 'TIME'),
    ).toHaveAttribute('datetime', purchase.operation_date);
    expect(screen.getByText('Página 2 de 3')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Siguiente' })).toHaveAttribute(
      'href',
      '/cards/card?period=custom&from=2027-01-01&to=2027-01-07&page=3',
    );
    expect(screen.getByRole('link', { name: 'Anterior' })).toHaveAttribute(
      'href',
      '/cards/card?period=custom&from=2027-01-01&to=2027-01-07&page=1',
    );
  });

  it('offers navigation for a historical week', async () => {
    await show({ period: 'week', anchor: '2027-01-01' });
    expect(
      screen.getByRole('link', { name: 'Semana siguiente' }),
    ).toHaveAttribute('href', '/cards/card?period=week&anchor=2027-01-04');
    expect(screen.getByRole('link', { name: 'Semana anterior' })).toBeVisible();
    expect(screen.getByText('No hay compras en este período.')).toBeVisible();
  });

  it('marks the current month and offers previous months', async () => {
    await show({});
    expect(screen.getByRole('link', { name: 'Mes hasta hoy' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Mes anterior' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Mes siguiente' })).toBeNull();
  });

  it('shows purchases and payments in their historical cycle', async () => {
    await show(
      { view: 'statements', cycle: '2027-01' },
      { rows: [purchase, payment], count: 2 },
    );
    expect(
      screen.getByRole('link', { name: 'Estados de cuenta' }),
    ).toHaveAttribute('aria-current', 'page');
    const cycle = within(
      screen.getByRole('region', { name: 'Período de corte' }),
    );
    expect(
      cycle.getByRole('link', { name: 'Corte siguiente' }),
    ).toHaveAttribute('href', '/cards/card?view=statements&cycle=2027-02');
    expect(cycle.queryByText(/Ciclo en curso/)).toBeNull();
    const movements = within(
      screen.getByRole('region', { name: 'Movimientos del corte' }),
    );
    expect(movements.getByText('Pago de tarjeta')).toBeVisible();
    expect(movements.getByText('Supermercado')).toBeVisible();
    expect(movements.getAllByText(/Original/)).toHaveLength(1);
  });

  it('handles open, empty statements and missing cutoff configuration', async () => {
    await show({ view: 'statements' });
    expect(screen.getByText(/Ciclo en curso/)).toBeVisible();
    expect(screen.getByText('No hay movimientos en este corte.')).toBeVisible();
  });

  it('prompts for a missing cutoff', async () => {
    const params = { view: 'statements' };
    await show(params, { window: historyWindow(params, today, null) });
    expect(screen.getByText(/Configura el día de corte/)).toBeVisible();
    expect(
      screen.queryByRole('region', { name: 'Movimientos del corte' }),
    ).toBeNull();
  });

  it('shows invalid range feedback and recovers an out-of-range page', async () => {
    await show({ period: 'custom', from: today, to: '2027-01-01' });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Selecciona fechas válidas',
    );
  });

  it('links to the first page when the current page is empty', async () => {
    await show({ page: '5' });
    expect(screen.getByText('Esta página no tiene resultados.')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Primera página' }),
    ).toHaveAttribute(
      'href',
      '/cards/card?period=month&anchor=2027-01-07&page=1',
    );
  });
});

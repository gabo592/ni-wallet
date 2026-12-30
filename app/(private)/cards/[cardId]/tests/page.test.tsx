import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CardHistoryScreen } from '@/features/cards/ui/card-history-screen';
import Page from '../page';

vi.mock('@/features/cards/ui/card-history-screen', () => ({
  CardHistoryScreen: vi.fn(),
}));

describe('Card history page', () => {
  it('forwards route inputs and exposes a loading state', () => {
    const input = {
      params: Promise.resolve({ cardId: 'card' }),
      searchParams: Promise.resolve({ period: 'week' }),
    };
    const boundary = Page(input);
    expect(boundary.props.children.type).toBe(CardHistoryScreen);
    expect(boundary.props.children.props).toEqual(input);
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Cargando historial de tarjeta',
    );
  });
});

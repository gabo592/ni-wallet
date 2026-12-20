import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CategoriesScreen } from '../categories-screen';
vi.mock('../../server/queries', () => ({
  getCategories: async () => ({ categories: [] }),
}));
vi.mock('../categories-panel', () => ({
  CategoriesPanel: ({ categories }: { categories: unknown[] }) => (
    <div>{categories.length}</div>
  ),
}));
describe('CategoriesScreen', () => {
  it('streams the authenticated panel after the loading state', async () => {
    const boundary = CategoriesScreen().props.children;
    render(boundary.props.fallback);
    expect(screen.getByRole('status')).toHaveAccessibleName(
      'Cargando categorías',
    );
    render(await boundary.props.children.type());
    expect(screen.getByText('0')).toBeVisible();
  });
});

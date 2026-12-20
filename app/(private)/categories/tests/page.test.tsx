import { render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import CategoriesPage, { metadata } from '../page';
vi.mock('@/features/categories/ui/categories-screen', () => ({
  CategoriesScreen: () => <h1>Categorías</h1>,
}));
describe('CategoriesPage', () => {
  it('renders the categories screen', () => {
    render(<CategoriesPage />);
    expect(screen.getByRole('heading')).toHaveTextContent(
      String(metadata.title),
    );
  });
});

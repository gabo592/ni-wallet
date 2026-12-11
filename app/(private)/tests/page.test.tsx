import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Home from '../page';
vi.mock('@/features/home/ui/home-screen', () => ({
  HomeScreen: () => <p>Inicio privado</p>,
}));
describe('Private app home page', () => {
  it('composes the home screen', () => {
    render(<Home />);
    expect(screen.getByText('Inicio privado')).toBeVisible();
  });
});

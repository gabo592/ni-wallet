import { fireEvent, render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import CategoriesError from '../error';
describe('CategoriesError', () => {
  it('retries loading the category list', () => {
    const retry = vi.fn();
    render(<CategoriesError retry={retry} />);
    fireEvent.click(screen.getByRole('button'));
    expect(retry).toHaveBeenCalledOnce();
  });
});

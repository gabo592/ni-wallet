import { fireEvent, render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import TransactionsError from '../error';
describe('TransactionsError', () => {
  it('retries loading the category list', () => {
    const retry = vi.fn();
    render(<TransactionsError retry={retry} />);
    fireEvent.click(screen.getByRole('button'));
    expect(retry).toHaveBeenCalledOnce();
  });
});

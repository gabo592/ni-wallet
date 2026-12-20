import { fireEvent, render, screen } from '@testing-library/react';
import { it, describe, expect, vi } from 'vitest';
import AccountsError from '../error';
describe('AccountsError', () => {
  it('retries loading the account list', () => {
    const retry = vi.fn();
    render(<AccountsError retry={retry} />);
    fireEvent.click(screen.getByRole('button'));
    expect(retry).toHaveBeenCalledOnce();
  });
});

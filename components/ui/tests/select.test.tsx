import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectTrigger,
  SelectItem,
  SelectSeparator,
} from '../select';
describe('Select', () => {
  it('exposes grouped options with a label and separator', async () => {
    const u = userEvent.setup();
    render(
      <Select>
        <SelectTrigger>Marca</SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Red</SelectLabel>
            <SelectItem value="visa">Visa</SelectItem>
            <SelectSeparator />
            <SelectItem value="other">Otra</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>,
    );
    await u.click(screen.getByRole('combobox'));
    await waitFor(() => expect(screen.getByText('Red')).toBeVisible());
    expect(
      document.querySelector('[data-slot="select-separator"]'),
    ).toBeVisible();
  });
});

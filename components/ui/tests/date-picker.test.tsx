import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DatePicker } from '../date-picker';

describe('DatePicker', () => {
  it('uses shadcn selects and clamps the month when changing to a limited year', async () => {
    const user = userEvent.setup();
    render(
      <DatePicker
        aria-label="Período"
        monthOnly
        defaultValue="2024-12"
        max="2025-04"
      />,
    );
    await user.click(
      screen.getByRole('button', { name: 'Abrir selector de mes' }),
    );
    const picker = within(
      await screen.findByRole('dialog', { name: 'Selector de mes' }),
    );
    await user.click(picker.getByRole('combobox', { name: 'Año' }));
    await user.click(await screen.findByRole('option', { name: '2025' }));
    expect(picker.getByRole('combobox', { name: 'Mes' })).toHaveTextContent(
      'abril',
    );
    expect(
      picker.getByRole('button', { name: 'Mes siguiente' }),
    ).toBeDisabled();
    await user.click(picker.getByRole('combobox', { name: 'Mes' }));
    expect(await screen.findByRole('option', { name: 'mayo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(screen.getByRole('option', { name: 'marzo' }));
    await user.click(picker.getByRole('button', { name: 'Mes anterior' }));
    await user.click(picker.getByRole('button', { name: 'Elegir mes' }));
    expect(screen.getByRole('textbox', { name: 'Período' })).toHaveValue(
      '2025-02',
    );
  });

  it('does not navigate before the first year', async () => {
    const user = userEvent.setup();
    render(<DatePicker monthOnly defaultValue="0001-01" />);
    await user.click(
      screen.getByRole('button', { name: 'Abrir selector de mes' }),
    );
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled();
  });

  it('selects an ISO date and blocks calendar days after the maximum', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    function Controlled() {
      const [value, setValue] = useState('2025-02-22');
      return (
        <DatePicker
          aria-label="Fecha"
          value={value}
          max="2025-02-15"
          onValueChange={(next) => {
            change(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole('button', { name: 'Abrir calendario' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Calendario' }),
    );
    expect(
      dialog.getByRole('button', { name: /16 de febrero/ }),
    ).toBeDisabled();
    await user.click(dialog.getByRole('button', { name: /14 de febrero/ }));
    expect(change).toHaveBeenCalledWith('2025-02-14');
    expect(screen.getByRole('textbox', { name: 'Fecha' })).toHaveValue(
      '2025-02-14',
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each([undefined, '2025-04'])(
    'selects only the month with maximum %s',
    async (max) => {
      const user = userEvent.setup();
      render(
        <DatePicker
          aria-label="Mes"
          monthOnly
          defaultValue="2025-02"
          max={max}
        />,
      );
      await user.click(
        screen.getByRole('button', { name: 'Abrir selector de mes' }),
      );
      const dialog = within(
        await screen.findByRole('dialog', { name: 'Selector de mes' }),
      );
      await user.click(dialog.getByRole('button', { name: /mes siguiente/i }));
      await user.click(dialog.getByRole('button', { name: 'Elegir mes' }));
      expect(screen.getByRole('textbox', { name: 'Mes' })).toHaveValue(
        '2025-03',
      );
    },
  );

  it('supports manual updates and safely opens after an invalid typed date', async () => {
    const user = userEvent.setup();
    render(<DatePicker aria-label="Fecha" defaultValue="2025-02-15" />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Fecha' }), {
      target: { value: '2025-02-31' },
    });
    expect(screen.getByRole('textbox', { name: 'Fecha' })).toHaveValue(
      '2025-02-31',
    );
    await user.click(screen.getByRole('button', { name: 'Abrir calendario' }));
    expect(await screen.findByRole('dialog')).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

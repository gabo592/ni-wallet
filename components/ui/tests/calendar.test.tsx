import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { es } from 'date-fns/locale';
import { describe, expect, it, vi } from 'vitest';
import { Calendar } from '../calendar';

const date = (day: number) => new Date(2025, 1, day);

describe('Calendar', () => {
  it('labels optional calendar dropdowns in Spanish', () => {
    render(
      <Calendar
        captionLayout="dropdown"
        defaultMonth={date(1)}
        startMonth={new Date(2025, 0, 1)}
        endMonth={new Date(2025, 11, 1)}
      />,
    );
    expect(
      screen.getByRole('combobox', { name: 'Elegir mes' }),
    ).toHaveDisplayValue('feb');
    expect(
      screen.getByRole('combobox', { name: 'Elegir año' }),
    ).toHaveDisplayValue('2025');
  });

  it('displays week numbers and switches to another month', async () => {
    const user = userEvent.setup();
    render(<Calendar showWeekNumber defaultMonth={date(1)} locale={es} />);
    expect(screen.getByLabelText('Número de semana')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /mes anterior/i }));
    expect(screen.getByText(/enero.*2025/i)).toBeVisible();
  });

  it('marks selections and keeps the focused day keyboard-accessible', async () => {
    const user = userEvent.setup();
    const select = vi.fn();
    render(
      <Calendar
        mode="range"
        today={date(12)}
        autoFocus
        selected={{ from: date(11), to: date(13) }}
        defaultMonth={date(1)}
        onSelect={select}
      />,
    );
    const [from, middle, to] = [11, 12, 13].map((day) =>
      screen.getByRole('button', { name: new RegExp(day + ' de febrero') }),
    );
    expect(from).toHaveAttribute('data-range-start', 'true');
    expect(middle).toHaveAccessibleName(/Hoy/);
    expect(middle).toHaveAttribute('data-range-middle', 'true');
    expect(to).toHaveAttribute('data-range-end', 'true');
    await user.click(screen.getByRole('button', { name: /15 de febrero/ }));
    expect(select).toHaveBeenCalled();
  });
});

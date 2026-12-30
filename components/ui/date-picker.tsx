'use client';

import { useState, type ComponentProps } from 'react';
import {
  addMonths,
  format,
  isValid,
  min,
  parseISO,
  setMonth as withMonth,
  setYear,
  startOfMonth,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';
import { Calendar } from './calendar';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

type DatePickerProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'max'
> & {
  value?: string;
  defaultValue?: string;
  max?: string;
  monthOnly?: boolean;
  onValueChange?: (value: string) => void;
};

function parseCalendarValue(value: string) {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(value)) return undefined;
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
}

function MonthPicker({
  month,
  initial,
  maximum,
  onMonthChange,
  onSelect,
}: {
  month: Date;
  initial: Date;
  maximum: Date | undefined;
  onMonthChange: (value: Date) => void;
  onSelect: (value: Date) => void;
}) {
  const firstYear = Math.max(1, initial.getFullYear() - 100);
  const lastYear = Math.min(
    9999,
    maximum?.getFullYear() ?? initial.getFullYear() + 100,
  );
  const limit = startOfMonth(
    maximum ?? setYear(withMonth(initial, 11), lastYear),
  );
  const selected = startOfMonth(month);
  const choices = [
    {
      label: 'Mes',
      value: String(selected.getMonth()),
      items: Array.from({ length: 12 }, (_, index) => {
        const date = withMonth(selected, index);
        return {
          value: String(index),
          label: format(date, 'LLLL', { locale: es }),
          disabled: date > limit,
        };
      }),
      change: (value: string) => withMonth(selected, Number(value)),
    },
    {
      label: 'Año',
      value: String(selected.getFullYear()),
      items: Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
        const value = String(firstYear + index);
        return { value, label: value, disabled: false };
      }),
      change: (value: string) => setYear(selected, Number(value)),
    },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {choices.map(({ label, value, items, change }) => (
          <Select
            key={label}
            items={items}
            value={value}
            onValueChange={(next) =>
              onMonthChange(min([change(String(next)), limit]))
            }
          >
            <SelectTrigger aria-label={label} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              alignItemWithTrigger={false}
              className="max-h-[min(14rem,var(--available-height))]"
            >
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    disabled={item.disabled}
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Mes anterior"
          disabled={
            selected.getFullYear() === firstYear && selected.getMonth() === 0
          }
          onClick={() => onMonthChange(addMonths(selected, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Button
          type="button"
          className="flex-1"
          onClick={() => onSelect(selected)}
        >
          Elegir mes
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Mes siguiente"
          disabled={selected >= limit}
          onClick={() => onMonthChange(addMonths(selected, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </>
  );
}

export function DatePicker({
  value,
  defaultValue = '',
  max,
  monthOnly = false,
  onValueChange,
  disabled,
  ...props
}: DatePickerProps) {
  const [draft, setDraft] = useState(defaultValue);
  const [month, setMonth] = useState<Date | null>(null);
  const text = value ?? draft;
  const selected = parseCalendarValue(text);
  const maximum = parseCalendarValue(max ?? '');
  const anchor = selected ?? maximum ?? new Date();
  const initial = maximum && anchor > maximum ? maximum : anchor;

  function update(next: string) {
    if (value === undefined) setDraft(next);
    onValueChange?.(next);
  }

  function choose(date: Date) {
    update(format(date, monthOnly ? 'yyyy-MM' : 'yyyy-MM-dd'));
    setMonth(null);
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <Input
        type="text"
        value={text}
        onChange={(event) => update(event.target.value)}
        disabled={disabled}
        max={max}
        maxLength={monthOnly ? 7 : 10}
        pattern={monthOnly ? '[0-9]{4}-[0-9]{2}' : '[0-9]{4}-[0-9]{2}-[0-9]{2}'}
        placeholder={monthOnly ? 'AAAA-MM' : 'AAAA-MM-DD'}
        {...props}
      />
      <Popover
        open={month !== null}
        onOpenChange={(next) => setMonth(next ? initial : null)}
      >
        <PopoverTrigger
          aria-label={monthOnly ? 'Abrir selector de mes' : 'Abrir calendario'}
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={disabled}
            />
          }
        >
          <CalendarDays aria-hidden />
        </PopoverTrigger>
        <PopoverContent
          align="end"
          aria-label={monthOnly ? 'Selector de mes' : 'Calendario'}
          className={monthOnly ? 'w-64' : 'w-auto p-0'}
        >
          {month &&
            (monthOnly ? (
              <MonthPicker
                month={month}
                initial={initial}
                maximum={maximum}
                onMonthChange={setMonth}
                onSelect={choose}
              />
            ) : (
              <Calendar
                locale={es}
                mode="single"
                required
                selected={selected}
                month={month}
                onMonthChange={setMonth}
                endMonth={maximum}
                disabled={maximum && { after: maximum }}
                onSelect={choose}
              />
            ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

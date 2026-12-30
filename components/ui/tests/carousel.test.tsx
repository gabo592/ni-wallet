import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  useCarousel,
} from '../carousel';

const useEmbla = vi.hoisted(() => vi.fn());
vi.mock('embla-carousel-react', () => ({ default: useEmbla }));

function fixture() {
  const listeners = new Map<string, () => void>();
  const api = {
    canScrollPrev: vi.fn(() => false),
    canScrollNext: vi.fn(() => true),
    scrollPrev: vi.fn(),
    scrollNext: vi.fn(),
    on: vi.fn((event: string, notify: () => void) =>
      listeners.set(event, notify),
    ),
    off: vi.fn((event: string) => listeners.delete(event)),
  };
  useEmbla.mockReturnValue([vi.fn(), api]);
  return { api, listeners };
}

describe('Carousel', () => {
  it('renders disabled navigation in the server HTML', () => {
    fixture();
    const html = renderToString(
      <Carousel>
        <CarouselNext aria-label="Siguiente" />
      </Carousel>,
    );
    expect(html).toContain('disabled=');
  });
  it('reads navigation on mount and tracks selection and reinitialization', async () => {
    const { api, listeners } = fixture();
    const setApi = vi.fn();
    const view = render(
      <Carousel setApi={setApi}>
        <CarouselContent>
          <CarouselItem>Vista</CarouselItem>
        </CarouselContent>
        <CarouselPrevious aria-label="Anterior" />
        <CarouselNext aria-label="Siguiente" />
      </Carousel>,
    );
    const prev = screen.getByRole('button', { name: 'Anterior' });
    const next = screen.getByRole('button', { name: 'Siguiente' });
    expect(setApi).toHaveBeenCalledWith(api);
    expect(screen.getByRole('group', { name: '' })).toHaveTextContent('Vista');
    expect(prev).toBeDisabled();
    expect(next).toBeEnabled();
    await userEvent.click(next);
    expect(api.scrollNext).toHaveBeenCalledOnce();
    api.canScrollPrev.mockReturnValue(true);
    api.canScrollNext.mockReturnValue(false);
    act(() => listeners.get('select')?.());
    expect(prev).toBeEnabled();
    expect(next).toBeDisabled();
    await userEvent.click(prev);
    expect(api.scrollPrev).toHaveBeenCalledOnce();
    api.canScrollNext.mockReturnValue(true);
    act(() => listeners.get('reInit')?.());
    expect(next).toBeEnabled();
    view.unmount();
    expect(listeners.size).toBe(0);
    expect(api.off.mock.calls.map(([event]) => event)).toEqual([
      'select',
      'reInit',
    ]);
  });

  it('supports keyboard controls and vertical layout', () => {
    const { api } = fixture();
    render(
      <Carousel orientation="vertical">
        <CarouselContent>
          <CarouselItem>Vista</CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>,
    );
    expect(useEmbla).toHaveBeenCalledWith({ axis: 'y' }, undefined);
    expect(screen.getByRole('group')).toHaveClass('pt-4');
    const region = screen.getByRole('region');
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    fireEvent.keyDown(region, { key: 'Enter' });
    expect(api.scrollPrev).toHaveBeenCalledOnce();
    expect(api.scrollNext).toHaveBeenCalledOnce();
  });

  it('disables controls before initialization and requires carousel context', () => {
    useEmbla.mockReturnValue([vi.fn(), undefined]);
    render(
      <Carousel>
        <CarouselNext />
      </Carousel>,
    );
    expect(screen.getByRole('button')).toBeDisabled();
    function OutsideCarousel() {
      useCarousel();
      return null;
    }
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<OutsideCarousel />)).toThrow(/must be used within/);
  });
});

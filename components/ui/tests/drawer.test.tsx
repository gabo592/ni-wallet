import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
  DrawerTrigger,
} from '../drawer';

describe('Drawer', () => {
  it.each(['up', 'left'] as const)(
    'renders snap points for a %s drawer',
    (swipeDirection) => {
      render(
        <Drawer open swipeDirection={swipeDirection} snapPoints={[0.5, 1]}>
          <DrawerContent>
            <DrawerTitle>Detalles</DrawerTitle>
            <DrawerDescription>Información</DrawerDescription>
          </DrawerContent>
        </Drawer>,
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute(
        'data-swipe-axis',
        swipeDirection === 'up' ? 'y' : 'x',
      );
      expect(dialog).toHaveAttribute('data-snap-points');
      expect(
        document.querySelector('[data-slot="drawer-overlay"]'),
      ).toHaveAttribute('data-snap-points');
    },
  );

  it('omits the overlay for a nonmodal drawer with no snap points', () => {
    render(
      <Drawer open modal={false} snapPoints={[]}>
        <DrawerContent>
          <DrawerTitle>Detalles</DrawerTitle>
          <DrawerDescription>Información</DrawerDescription>
        </DrawerContent>
      </Drawer>,
    );
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-snap-points');
    expect(document.querySelector('[data-slot="drawer-overlay"]')).toBeNull();
  });

  it('requires a drawer root for content', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<DrawerContent />)).toThrow(
      'useDrawer must be used within a Drawer.',
    );
  });

  it.each([true, false])(
    'opens, closes and supports an optional handle (%s)',
    async (showSwipeHandle) => {
      const user = userEvent.setup();
      render(
        <Drawer showSwipeHandle={showSwipeHandle}>
          <DrawerTrigger>Abrir</DrawerTrigger>
          <DrawerContent>
            <DrawerTitle>Detalles</DrawerTitle>
            <DrawerDescription>Información de la tarjeta.</DrawerDescription>
            <DrawerFooter>
              <DrawerClose>Cerrar</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>,
      );
      await user.click(screen.getByRole('button', { name: 'Abrir' }));
      expect(
        await screen.findByRole('dialog', { name: 'Detalles' }),
      ).toBeVisible();
      expect(
        Boolean(document.querySelector('[data-slot="drawer-swipe-handle"]')),
      ).toBe(showSwipeHandle);
      await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    },
  );
});

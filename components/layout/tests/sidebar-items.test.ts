import { describe, expect, it } from 'vitest';
import {
  CreditCard,
  ChartPie,
  ArrowLeftRight,
  Wallet,
  House,
  Tags,
} from 'lucide-react';
import { sidebarItems } from '../sidebar-items';

describe('sidebarItems', () => {
  it('exposes only implemented navigation destinations with stable identifiers', () => {
    expect(sidebarItems).toEqual([
      { id: 'home', icon: House, text: 'Inicio', href: '/' },
      { id: 'accounts', icon: Wallet, text: 'Cuentas', href: '/accounts' },
      {
        id: 'transactions',
        icon: ArrowLeftRight,
        text: 'Movimientos',
        href: '/transactions',
      },
      { id: 'cards', icon: CreditCard, text: 'Tarjetas', href: '/cards' },
      { id: 'budgets', icon: ChartPie, text: 'Presupuestos', href: '/budgets' },
      { id: 'categories', icon: Tags, text: 'Categorías', href: '/categories' },
    ]);
  });
});

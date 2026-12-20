import { describe, expect, it } from 'vitest';
import { Wallet, House } from 'lucide-react';
import { sidebarItems } from '../sidebar-items';

describe('sidebarItems', () => {
  it('exposes only implemented navigation destinations with stable identifiers', () => {
    expect(sidebarItems).toEqual([
      { id: 'home', icon: House, text: 'Inicio', href: '/' },
      { id: 'accounts', icon: Wallet, text: 'Cuentas', href: '/accounts' },
    ]);
  });
});

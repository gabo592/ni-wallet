import { Wallet, House, type LucideIcon } from 'lucide-react';

interface SidebarItem {
  id: string;
  icon: LucideIcon;
  text: string;
  href: string;
}

export const sidebarItems: readonly SidebarItem[] = [
  { id: 'home', icon: House, text: 'Inicio', href: '/' },
  { id: 'accounts', icon: Wallet, text: 'Cuentas', href: '/accounts' },
];

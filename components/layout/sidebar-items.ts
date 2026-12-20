import {
  ArrowLeftRight,
  Wallet,
  House,
  Tags,
  type LucideIcon,
} from 'lucide-react';

interface SidebarItem {
  id: string;
  icon: LucideIcon;
  text: string;
  href: string;
}

export const sidebarItems: readonly SidebarItem[] = [
  { id: 'home', icon: House, text: 'Inicio', href: '/' },
  { id: 'accounts', icon: Wallet, text: 'Cuentas', href: '/accounts' },
  {
    id: 'transactions',
    icon: ArrowLeftRight,
    text: 'Movimientos',
    href: '/transactions',
  },
  { id: 'categories', icon: Tags, text: 'Categorías', href: '/categories' },
];

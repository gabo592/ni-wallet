import type { Metadata } from 'next';
import { AccountsScreen } from '@/features/accounts/ui/accounts-screen';

export const metadata: Metadata = { title: 'Cuentas' };

export default function AccountsPage() {
  return <AccountsScreen />;
}

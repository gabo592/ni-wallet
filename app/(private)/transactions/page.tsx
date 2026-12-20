import type { Metadata } from 'next';
import { TransactionsScreen } from '@/features/transactions/ui/transactions-screen';

export const metadata: Metadata = { title: 'Movimientos' };

export default function TransactionsPage({
  searchParams,
}: PageProps<'/transactions'>) {
  return <TransactionsScreen params={searchParams} />;
}

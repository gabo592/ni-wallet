import { CardsScreen } from '@/features/cards/ui/cards-screen';
import { lookupRate } from '@/features/transactions/server/actions';
export const metadata = { title: 'Tarjetas de crédito' };
export default function CardsPage() {
  return <CardsScreen quote={lookupRate} />;
}

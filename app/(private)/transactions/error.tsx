'use client';
import { Button } from '@/components/ui/button';
export default function TransactionsError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="mb-4 text-xl font-semibold">
        No pudimos cargar tus movimientos
      </h1>
      <Button
        id="transactions-retry"
        data-test-id="transactions-retry"
        onClick={retry}
      >
        Volver a intentar
      </Button>
    </div>
  );
}

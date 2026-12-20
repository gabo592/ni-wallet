'use client';
import { Button } from '@/components/ui/button';
export default function AccountsError({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="mb-4 text-xl font-semibold">
        No pudimos cargar tus cuentas
      </h1>
      <Button id="accounts-retry" data-test-id="accounts-retry" onClick={retry}>
        Volver a intentar
      </Button>
    </div>
  );
}

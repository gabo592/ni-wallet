import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getAccounts } from '../server/queries';
import { AccountsPanel } from './accounts-panel';

async function AccountList() {
  return <AccountsPanel {...await getAccounts()} />;
}
export function AccountsScreen() {
  return (
    <section
      id="accounts-screen"
      data-test-id="accounts-screen"
      className="mx-auto w-full min-w-0 max-w-5xl pb-6 lg:pt-4"
    >
      <Suspense
        fallback={
          <Skeleton
            role="status"
            aria-label="Cargando cuentas"
            className="h-48 w-full"
          />
        }
      >
        <AccountList />
      </Suspense>
    </section>
  );
}

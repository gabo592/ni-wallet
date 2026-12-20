import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { getCategories } from '../server/queries';
import { CategoriesPanel } from './categories-panel';

async function CategoryList() {
  return <CategoriesPanel {...await getCategories()} />;
}
export function CategoriesScreen() {
  return (
    <section
      id="categories-screen"
      data-test-id="categories-screen"
      className="mx-auto w-full min-w-0 max-w-5xl pb-6 lg:pt-4"
    >
      <Suspense
        fallback={
          <Skeleton
            role="status"
            aria-label="Cargando categorías"
            className="h-48 w-full"
          />
        }
      >
        <CategoryList />
      </Suspense>
    </section>
  );
}

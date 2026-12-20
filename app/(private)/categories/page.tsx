import type { Metadata } from 'next';
import { CategoriesScreen } from '@/features/categories/ui/categories-screen';

export const metadata: Metadata = { title: 'Categorías' };

export default function CategoriesPage() {
  return <CategoriesScreen />;
}

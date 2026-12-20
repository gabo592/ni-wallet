'use client';

import { ArrowLeftIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function BackButton({ id }: { id: string }) {
  const router = useRouter();

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.replace('/');
  }

  return (
    <Button
      id={id}
      data-test-id={id}
      type="button"
      variant="ghost"
      onClick={handleBack}
    >
      <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
      Volver
    </Button>
  );
}

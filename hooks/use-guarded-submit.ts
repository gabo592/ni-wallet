'use client';

import { useRef, type BaseSyntheticEvent } from 'react';

export function useGuardedSubmit(
  submit: (event?: BaseSyntheticEvent) => Promise<void>,
) {
  const submitting = useRef(false);

  return async (event?: BaseSyntheticEvent) => {
    event?.preventDefault();
    if (submitting.current) return;

    submitting.current = true;
    try {
      await submit(event);
    } finally {
      submitting.current = false;
    }
  };
}

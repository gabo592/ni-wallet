'use client';

import { useEffect } from 'react';

export function usePwaRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((error: unknown) =>
          console.error('Could not register the PWA:', error),
        );
    }
  }, []);
}

import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';
import { PrivateShell } from '@/features/auth/ui/private-shell';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: PropsWithChildren) {
  return <PrivateShell>{children}</PrivateShell>;
}

'use client';

import { usePathname } from 'next/navigation';
import { useSidebar } from '@/components/ui/sidebar';

export function useAppSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return {
    isActive: (href: string) => pathname === href,
    closeMobile: () => setOpenMobile(false),
  };
}

import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Solo rutas que utilizan sesión. Amplía este listado al agregar nuevas rutas autenticadas.
export const config = {
  matcher: ['/dashboard/:path*', '/auth/:path*'],
};

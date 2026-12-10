import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    // App and auth routes use sessions; infrastructure and PWA assets do not.
    '/((?!_next(?:/|$)|_vercel(?:/|$)|images(?:/|$)|docs(?:/|$)|favicon\\.ico$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|sw\\.js$|offline\\.html$).*)',
  ],
};

import 'server-only';

import { createClient } from '@/lib/supabase/server';

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    // Sesión ausente/expirada no equivale a una caída del servicio de autenticación.
    if (
      error.name === 'AuthSessionMissingError' ||
      error.status === 401 ||
      error.status === 403
    ) {
      return null;
    }
    throw error;
  }

  return data.user;
}

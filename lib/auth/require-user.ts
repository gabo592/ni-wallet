import 'server-only';

import { getCurrentUser } from './session';

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Debes iniciar sesión para realizar esta operación.');
  }

  return user;
}

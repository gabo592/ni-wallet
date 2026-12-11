import 'server-only';

import { getCurrentUser } from './session';

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Authentication is required for this operation.');
  }

  return user;
}

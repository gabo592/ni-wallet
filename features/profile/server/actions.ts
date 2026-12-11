'use server';

import { randomUUID } from 'node:crypto';
import { flattenError } from 'zod';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { AVATAR_BUCKET, signAvatarUrl } from '@/lib/supabase/avatars';
import { profileFormSchema, avatarFileSchema } from '../models/schemas';
import type { UpdateProfileResult } from '../models/types';
import { prepareAvatar } from './avatar-image';

type Client = Awaited<ReturnType<typeof createClient>>;

async function removeObject(supabase: Client, path: string) {
  try {
    const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    return !error;
  } catch {
    return false;
  }
}

export async function updateProfile(
  input: unknown,
  upload?: FormData,
): Promise<UpdateProfileResult> {
  const parsed = profileFormSchema.safeParse(input);

  if (!parsed.success)
    return {
      status: 'error',
      message: 'Revisa los campos del formulario.',
      fieldErrors: flattenError(parsed.error).fieldErrors,
    };

  if (upload !== undefined && !(upload instanceof FormData))
    return { status: 'error', message: 'Revisa la foto de perfil.' };

  const file = upload?.get('avatar') ?? null;

  if (file !== null) {
    const validated = avatarFileSchema.safeParse(file);

    if (!validated.success)
      return {
        status: 'error',
        message: 'Revisa la foto de perfil.',
        fieldErrors: {
          avatarFile: validated.error.issues.map((issue) => issue.message),
        },
      };

    if (parsed.data.removeAvatar)
      return {
        status: 'error',
        message:
          'Elige una foto o quita la actual, pero no ambas opciones a la vez.',
      };
  }

  let supabase: Client | undefined;
  let uploadedPath: string | undefined;
  let committed = false;

  try {
    const user = await getCurrentUser();

    if (!user)
      return {
        status: 'unauthenticated',
        message:
          'Tu sesión ha expirado. Inicia sesión para actualizar tu perfil.',
      };

    supabase = await createClient();

    let previousPath: string | null = null;

    const avatarChanged = file !== null || parsed.data.removeAvatar === true;

    if (avatarChanged) {
      const current = await supabase
        .from('profiles')
        .select('avatar_path')
        .eq('id', user.id)
        .maybeSingle();

      if (current.error || !current.data)
        return {
          status: 'error',
          message: 'No se pudo cargar tu perfil. Inténtalo de nuevo.',
        };

      previousPath = current.data.avatar_path;
    }

    const patch: { display_name: string | null; avatar_path?: string | null } =
      { display_name: parsed.data.displayName || null };

    if (file !== null) {
      let image: Buffer;

      try {
        image = await prepareAvatar(file as File);
      } catch {
        return {
          status: 'error',
          message: 'No se pudo procesar la imagen.',
          fieldErrors: {
            avatarFile: [
              'La imagen no es válida. Elige un archivo JPG, PNG o WebP.',
            ],
          },
        };
      }

      const path = `${user.id}/${randomUUID()}.webp`;

      const { error } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, image, {
          contentType: 'image/webp',
          upsert: false,
          cacheControl: '60',
        });

      if (error)
        return {
          status: 'error',
          message: 'No se pudo subir tu foto. Inténtalo de nuevo.',
        };

      uploadedPath = path;
      patch.avatar_path = path;
    } else if (parsed.data.removeAvatar) {
      patch.avatar_path = null;
    }
    let update = supabase.from('profiles').update(patch).eq('id', user.id);
    // Prevent concurrent replacements from losing references or deleting a current photo.
    if (avatarChanged)
      update =
        previousPath === null
          ? update.is('avatar_path', null)
          : update.eq('avatar_path', previousPath);

    const { data, error } = await update
      .select('display_name, avatar_path')
      .maybeSingle();

    if (error || !data) {
      if (uploadedPath) await removeObject(supabase, uploadedPath);
      return {
        status: 'error',
        message: 'No se pudo guardar tu perfil. Inténtalo de nuevo.',
      };
    }

    committed = true;

    let warning: string | undefined;

    if (
      avatarChanged &&
      previousPath &&
      previousPath !== data.avatar_path &&
      !(await removeObject(supabase, previousPath))
    )
      warning = 'Perfil guardado. No pudimos eliminar la foto anterior.';

    const avatarUrl = await signAvatarUrl(supabase, user.id, data.avatar_path);

    if (data.avatar_path && !avatarUrl)
      warning =
        'Perfil guardado. No pudimos mostrar tu foto; vuelve a cargar la página.';

    revalidatePath('/', 'layout');

    return {
      status: 'success',
      profile: {
        displayName: data.display_name ?? '',
        avatarPath: data.avatar_path ?? null,
        avatarUrl,
        emailInitial:
          Array.from(user.email ?? '')[0]?.toLocaleUpperCase('es') || '?',
      },
      ...(warning ? { warning } : {}),
    };
  } catch {
    if (!committed && uploadedPath && supabase)
      await removeObject(supabase, uploadedPath);

    return {
      status: 'error',
      message:
        'No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.',
    };
  }
}

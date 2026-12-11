import { z } from 'zod';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const avatarFileSchema = z
  .file()
  .min(1, 'El archivo está vacío.')
  .max(MAX_AVATAR_BYTES, 'La imagen debe pesar como máximo 2 MB.')
  .mime([...AVATAR_MIME_TYPES], 'Elige una imagen JPG, PNG o WebP.');

export const profileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(80, 'El nombre debe tener como máximo 80 caracteres'),
  avatarFile: avatarFileSchema.nullable().optional(),
  removeAvatar: z.boolean().optional(),
});

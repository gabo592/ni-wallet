import 'server-only';
import sharp from 'sharp';

export async function prepareAvatar(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = sharp(bytes, { limitInputPixels: 16_000_000, failOn: 'error' });
  const metadata = await image.metadata();

  if (!['jpeg', 'png', 'webp'].includes(metadata.format ?? ''))
    throw new Error('Unsupported avatar format');

  return image
    .rotate()
    .resize(512, 512, { fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();
}

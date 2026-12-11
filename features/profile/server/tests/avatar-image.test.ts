import { describe, expect, it, vi } from 'vitest';
import sharp, { type Metadata } from 'sharp';
import { File as NodeFile } from 'node:buffer';
import { prepareAvatar } from '../avatar-image';
describe('prepareAvatar', () => {
  it.each(['png', 'jpeg', 'webp'] as const)(
    'normalizes %s images as stripped square WebP',
    async (format) => {
      const bytes = await sharp({
        create: { width: 700, height: 900, channels: 3, background: '#31ad57' },
      })
        .toFormat(format)
        .withMetadata({ orientation: 6 })
        .toBuffer();
      const file = new NodeFile([new Uint8Array(bytes)], 'input.' + format, {
        type: 'image/' + format,
      }) as unknown as File;
      const result = await prepareAvatar(file);
      const metadata = await sharp(result).metadata();
      expect(metadata.format).toBe('webp');
      expect(metadata.width).toBe(512);
      expect(metadata.height).toBe(512);
      expect(metadata.exif).toBeUndefined();
    },
  );
  it('rejects decoded metadata without a recognized format before encoding', async () => {
    const bytes = await sharp({
      create: { width: 2, height: 2, channels: 3, background: '#fff' },
    })
      .png()
      .toBuffer();
    const metadata = vi
      .spyOn(sharp.prototype, 'metadata')
      .mockResolvedValueOnce({} as Metadata);
    const file = new NodeFile([new Uint8Array(bytes)], 'input.png', {
      type: 'image/png',
    }) as unknown as File;
    await expect(prepareAvatar(file)).rejects.toThrow(
      'Unsupported avatar format',
    );
    expect(metadata).toHaveBeenCalledOnce();
  });
  it('rejects corrupt bytes even when named as an image', async () => {
    const file = new NodeFile(['not an image'], 'fake.png', {
      type: 'image/png',
    }) as unknown as File;
    await expect(prepareAvatar(file)).rejects.toThrow();
  });
  it('rejects unsupported decoded formats', async () => {
    const bytes = await sharp({
      create: { width: 2, height: 2, channels: 3, background: '#fff' },
    })
      .gif()
      .toBuffer();
    const file = new NodeFile(
      [new Uint8Array(bytes)],
      'fake.png',
    ) as unknown as File;
    await expect(prepareAvatar(file)).rejects.toThrow(
      'Unsupported avatar format',
    );
  });
});

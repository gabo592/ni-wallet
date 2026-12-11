import { describe, expect, it } from 'vitest';
import { profileFormSchema } from '../schemas';
describe('profileFormSchema', () => {
  it.each(['', '  ', 'Gabriel Aviles', 'a'.repeat(80)])(
    'accepts optional names and supported lengths: %s',
    (displayName) => {
      expect(profileFormSchema.parse({ displayName })).toEqual({
        displayName: displayName.trim(),
      });
    },
  );
  it.each([null, undefined, 42, 'a'.repeat(81)])(
    'rejects invalid names: %s',
    (displayName) => {
      expect(profileFormSchema.safeParse({ displayName }).success).toBe(false);
    },
  );
  it('strips account, identity and preference fields', () => {
    expect(
      profileFormSchema.parse({
        displayName: ' Ana ',
        id: 'other',
        email: 'x@example.com',
        password: 'secret',
        default_currency: 'USD',
      }),
    ).toEqual({ displayName: 'Ana' });
  });
});

describe('avatar file validation', () => {
  it('accepts the supported types at the size boundary', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp'])
      expect(
        profileFormSchema.safeParse({
          displayName: '',
          avatarFile: new File([new Uint8Array(2097152)], 'photo', { type }),
        }).success,
      ).toBe(true);
  });
  it('rejects zero bytes, oversized images and unsupported MIME types', () => {
    for (const file of [
      new File([], 'empty.png', { type: 'image/png' }),
      new File([new Uint8Array(2097153)], 'big.png', { type: 'image/png' }),
      new File(['svg'], 'bad.svg', { type: 'image/svg+xml' }),
    ])
      expect(
        profileFormSchema.safeParse({ displayName: '', avatarFile: file })
          .success,
      ).toBe(false);
  });
  it('keeps the photo optional', () => {
    expect(
      profileFormSchema.safeParse({ displayName: '', avatarFile: null })
        .success,
    ).toBe(true);
  });
});

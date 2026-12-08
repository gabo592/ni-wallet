import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../manifest';

describe('manifest', () => {
  it('supports installation and references existing icons', () => {
    const result = manifest();
    expect(result).toMatchObject({
      name: 'Ni Wallet',
      lang: 'es',
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: '192x192' }),
        expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
      ]),
    );
    for (const icon of result.icons!)
      expect(existsSync(resolve('public', icon.src.slice(1)))).toBe(true);
    expect(
      JSON.parse(readFileSync('public/docs/manifest.json', 'utf8')),
    ).toEqual(result);
  });
});

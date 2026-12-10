import { describe, expect, it } from 'vitest';
import sitemap from '../sitemap';

describe('sitemap', () => {
  it('omits private app and public auth routes', () => {
    expect(sitemap()).toEqual([]);
  });
});

import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  // The app is private and auth pages should not appear in search results.
  return [];
}

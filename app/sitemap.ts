import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  const now = new Date();
  return [
    { url: base + '/', lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: base + '/reserva', lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
    { url: base + '/meia-entrada', lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: base + '/privacidade', lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];
}

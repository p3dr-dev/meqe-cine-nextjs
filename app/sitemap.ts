import type { MetadataRoute } from 'next';
import { getUpcomingScreenings } from '@/lib/server/booking';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_BASE_URL ?? 'http://localhost:3000';
  const fixed: MetadataRoute.Sitemap = [
    { url: base + '/', changeFrequency: 'daily', priority: 1 },
    { url: base + '/reserva', changeFrequency: 'weekly', priority: 0.5 },
    { url: base + '/meia-entrada', changeFrequency: 'monthly', priority: 0.6 },
    { url: base + '/privacidade', changeFrequency: 'yearly', priority: 0.4 },
  ];
  try {
    const screenings = await getUpcomingScreenings();
    return [
      ...fixed,
      ...screenings.map((screening) => ({
        url: base + '/sessao/' + screening.id + '/assentos',
        changeFrequency: 'daily' as const,
        priority: 0.8,
      })),
    ];
  } catch {
    return fixed;
  }
}

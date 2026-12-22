import type { MetadataRoute } from 'next';
import { cards } from '@/lib/play';
import { SITE } from './layout';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await cards();
  return [{ url: SITE, lastModified: all.map((q) => q.week).sort().at(-1) }, ...all.map((q) => ({ url: `${SITE}/q/${q.slug}`, lastModified: q.week }))];
}

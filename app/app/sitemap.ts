import type { MetadataRoute } from 'next';
import { cards } from '@/lib/play';
import { report, shelf } from '@/lib/crowd';
import { GAME } from '@/lib/report';
import { SITE } from './layout';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await cards(), { ready } = await shelf();
  return [{ url: SITE, lastModified: all.map((q) => q.week).sort().at(-1) }, ...all.map((q) => ({ url: `${SITE}/q/${q.slug}`, lastModified: q.week })), { url: `${SITE}/reports` }, { url: `${SITE}/reports/${GAME}`, lastModified: report.weeks.at(-1) }, ...ready.map((q) => ({ url: `${SITE}/reports/${q.slug}`, lastModified: q.week }))];
}

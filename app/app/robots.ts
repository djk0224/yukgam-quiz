import type { MetadataRoute } from 'next';
import { SITE } from './layout';

export const dynamic = 'force-dynamic';
export default (): MetadataRoute.Robots => ({ rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${SITE}/sitemap.xml` });

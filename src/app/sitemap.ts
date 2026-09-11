import { getAllProductSlugs } from '@/lib/queries';

import type { MetadataRoute } from 'next';

const STATIC_PATHS = ['', '/crackers', '/about', '/safety', '/contact'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return [];

  let slugs: string[] = [];

  try {
    slugs = await getAllProductSlugs();
  } catch (error) {
    // A database blip should degrade the sitemap, not break the build.
    console.error('[sitemap] could not load products', error);
  }

  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: 'weekly',
    priority: path === '' ? 1 : 0.8,
    alternates: { languages: { ta: `${siteUrl}/ta${path}` } },
  }));

  for (const slug of slugs) {
    entries.push({
      url: `${siteUrl}/crackers/${slug}`,
      changeFrequency: 'weekly',
      priority: 0.6,
      alternates: { languages: { ta: `${siteUrl}/ta/crackers/${slug}` } },
    });
  }

  return entries;
}

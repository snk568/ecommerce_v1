import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // The admin panel, a customer's own confirmation page and their list are
      // all private; none of them should ever appear in a search result.
      disallow: ['/admin', '/ta/admin', '/order/', '/ta/order/', '/cart', '/ta/cart'],
    },
    sitemap: siteUrl ? `${siteUrl}/sitemap.xml` : undefined,
  };
}

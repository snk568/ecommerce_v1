import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import createNextIntlPlugin from 'next-intl/plugin';

import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/**
 * Host that serves product images — the ImageKit URL endpoint, e.g.
 * `ik.imagekit.io/your_id`. Only the hostname is needed here.
 */
const imageHost = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.replace(/^https?:\/\//, '')
  .replace(/\/.*$/, '')
  .replace(/\/$/, '');

/**
 * `connect-src` must allow ImageKit's upload endpoint, because admin photo
 * uploads go from the browser straight there rather than through this server.
 */
const isDev = process.env.NODE_ENV !== 'production';

const csp = [
  "default-src 'self'",
  // React's development build uses eval() to rebuild stack traces across
  // environments. Production never does, so the allowance is dev-only.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://ik.imagekit.io" + (imageHost ? ` https://${imageHost}` : ''),
  "font-src 'self' data:",
  `connect-src 'self' https://upload.imagekit.io https://ik.imagekit.io${
    isDev ? ' ws: http://localhost:* http://127.0.0.1:*' : ''
  }` + (imageHost ? ` https://${imageHost}` : ''),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /**
   * Pin the workspace root. Without this the bundler walks up looking for a
   * lockfile and can settle on the home directory, pulling unrelated files into
   * the build graph.
   */
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  poweredByHeader: false,
  images: {
    // ImageKit does the resizing and format negotiation at its own edge, so the
    // built-in optimiser is bypassed entirely.
    loader: 'custom',
    loaderFile: './src/lib/imagekit/next-loader.ts',
    remotePatterns: [{ protocol: 'https', hostname: 'ik.imagekit.io' }],
    // Product photos are capped at 1600px on upload, so anything above that
    // would ask ImageKit for a size it can never produce.
    deviceSizes: [320, 420, 640, 768, 1024, 1280, 1600],
    imageSizes: [64, 96, 128, 200, 256, 384],
  },
  // Both ship native or CommonJS internals the bundler should leave alone.
  serverExternalPackages: ['mongoose', 'exceljs'],
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);

import { redirect } from 'next/navigation';

import { AdminShell } from '@/components/admin/AdminShell';
import { getSession } from '@/lib/auth/guard';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { robots: { index: false, follow: false } };

// The panel reads live data on every request; nothing here may be cached.
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // The middleware already redirects unauthenticated visitors. This is the
  // second gate: middleware runs on the Edge and cannot reach the database, so
  // every server component below still verifies for itself.
  const session = await getSession();
  if (!session) redirect('/admin/login');

  return <AdminShell name={session.name}>{children}</AdminShell>;
}

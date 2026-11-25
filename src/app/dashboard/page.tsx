import type { Metadata } from 'next';

import { HomePage } from '@/features/dashboard/HomePage';

export const metadata: Metadata = { title: 'لوحة التاجر | Bayya3een' };

export default function DashboardPage() {
  return <HomePage />;
}

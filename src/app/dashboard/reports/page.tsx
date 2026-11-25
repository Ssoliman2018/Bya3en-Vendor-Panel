import type { Metadata } from 'next';

import { ReportsPage } from '@/features/finance/ReportsPage';

export const metadata: Metadata = { title: 'تقارير المبيعات | Bayya3een' };

export default function Page() {
  return <ReportsPage />;
}

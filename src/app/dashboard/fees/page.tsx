import type { Metadata } from 'next';

import { FeesPage } from '@/features/finance/FeesPage';

export const metadata: Metadata = { title: 'التسويات والاشتراك | Bayya3een' };

export default function Page() {
  return <FeesPage />;
}

import type { Metadata } from 'next';

import { FeesPage } from '@/features/finance/FeesPage';

export const metadata: Metadata = { title: 'الرسوم والتسويات | Bayya3een' };

export default function Page() {
  return <FeesPage />;
}

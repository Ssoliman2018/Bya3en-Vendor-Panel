import type { Metadata } from 'next';

import { ReviewPage } from '@/features/first-product/ReviewPage';

export const metadata: Metadata = { title: 'مراجعة منتجك | Bayya3een' };

export default function Page() {
  return <ReviewPage />;
}

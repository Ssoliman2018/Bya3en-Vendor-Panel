import type { Metadata } from 'next';

import { FirstProductPage } from '@/features/first-product/FirstProductPage';

export const metadata: Metadata = { title: 'أضف أول منتج | Bayya3een' };

export default function Page() {
  return <FirstProductPage />;
}

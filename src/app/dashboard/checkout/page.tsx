import type { Metadata } from 'next';

import { CheckoutPage } from '@/features/subscription/CheckoutPage';

export const metadata: Metadata = { title: 'دفع الاشتراك | Bayya3een' };

export default function Page() {
  return <CheckoutPage />;
}

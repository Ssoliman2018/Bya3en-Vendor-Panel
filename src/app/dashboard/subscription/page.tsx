import type { Metadata } from 'next';

import { SubscriptionPage } from '@/features/subscription/SubscriptionPage';

export const metadata: Metadata = { title: 'اشتراكي | Bayya3een' };

export default function Page() {
  return <SubscriptionPage />;
}

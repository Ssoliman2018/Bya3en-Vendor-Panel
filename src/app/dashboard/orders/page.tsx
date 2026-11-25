import type { Metadata } from 'next';

import { OrdersPage } from '@/features/orders/OrdersPage';

export const metadata: Metadata = { title: 'الطلبات | Bayya3een' };

export default function Page() {
  return <OrdersPage />;
}

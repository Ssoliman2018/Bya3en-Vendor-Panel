import type { Metadata } from 'next';

import { DocumentsPage } from '@/features/documents/DocumentsPage';

export const metadata: Metadata = { title: 'مستنداتي | Bayya3een' };

export default function Page() {
  return <DocumentsPage />;
}

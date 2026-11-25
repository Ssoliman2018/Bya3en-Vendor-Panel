import { MerchantFrame } from '@/features/dashboard/MerchantFrame';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <MerchantFrame>{children}</MerchantFrame>;
}

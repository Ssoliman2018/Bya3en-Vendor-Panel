import type { Metadata } from 'next';

import { LoginForm } from '@/features/auth/LoginForm';

export const metadata: Metadata = { title: 'دخول التاجر | Bayya3een' };

export default function LoginPage() {
  return <LoginForm />;
}

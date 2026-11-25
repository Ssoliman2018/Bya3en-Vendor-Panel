import type { Metadata } from 'next';

import { getOnboardingData } from '@/features/onboarding/data';
import { Wizard } from '@/features/onboarding/Wizard';

export const metadata: Metadata = { title: 'انضم لبياعين كتاجر | Bayya3een' };

export default async function OnboardingPage() {
  const { packages, categories } = await getOnboardingData();
  return <Wizard packages={packages} categories={categories} />;
}

import { cacheLife } from 'next/cache';

import type { Category, MerchantPackage } from '@/features/onboarding/constants';
import { supabase } from '@/lib/supabase';

export async function getOnboardingData(): Promise<{
  packages: MerchantPackage[];
  categories: Category[];
}> {
  'use cache';
  cacheLife('minutes');

  const [pk, cats] = await Promise.all([
    supabase
      .from('subscription_packages')
      .select('id, name_en, name_ar, price_egp, days, product_limit, fair_use_limit, features')
      .eq('party_type', 'merchant')
      .eq('is_active', true)
      .order('price_egp'),
    supabase.from('categories').select('id, name_ar, discount_min_pct, discount_max_pct').order('sort_order'),
  ]);
  if (pk.error) throw pk.error;
  if (cats.error) throw cats.error;

  return {
    packages: pk.data.map((p) => ({
      id: p.id,
      nameEn: p.name_en,
      nameAr: p.name_ar,
      price: Number(p.price_egp),
      days: p.days,
      limit: p.product_limit,
      fairUse: p.fair_use_limit,
      features: p.features ?? [],
    })),
    categories: cats.data.map((c) => ({
      id: c.id,
      name: c.name_ar,
      minDiscount: Number(c.discount_min_pct),
      maxDiscount: Number(c.discount_max_pct),
    })),
  };
}

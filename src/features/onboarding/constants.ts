import type { IconName } from '@/components/Icon';

/** Prototype js/merchant/onboarding.js — the 8-step merchant journey. */
export const STEPS: [string, IconName][] = [
  ['التسجيل', 'user'],
  ['بيانات النشاط', 'store'],
  ['الباقة', 'crown'],
  ['الدفع', 'card'],
  ['لوحة التاجر', 'dash'],
  ['أول منتج', 'box'],
  ['مراجعة بياعين', 'shield'],
  ['المنتج اتنشر', 'check'],
];

export const GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'المنوفية',
  'البحيرة',
  'أسيوط',
  'سوهاج',
  'المنيا',
];

/** Marketplace fee per category — same as `merchant_category_fee()` in the DB. */
export const CATEGORY_FEE: Record<string, number> = {
  mobiles: 6,
  electronics: 8,
  kitchen: 12,
  women: 15,
  men: 14,
  beauty: 13,
  market: 7,
  toys: 12,
};

export type PayMethod = 'card' | 'vf' | 'ip' | 'fawry';

/** Prototype `MERCHANT.PMI`: label, badge colour, badge text. */
export const PAY_METHODS: Record<PayMethod, [string, string, string]> = {
  card: ['كارت', '#0B0F2E', 'VISA'],
  vf: ['فودافون كاش', '#E60000', 'VF'],
  ip: ['إنستاباي', '#5B2C83', 'IP'],
  fawry: ['فوري', '#F4B400', 'FW'],
};

/** Demo OTP — there is no SMS provider in the prototype. */
export const DEMO_OTP = '2468';

export type MerchantPackage = {
  id: string;
  nameEn: string;
  nameAr: string;
  price: number;
  days: number;
  limit: number | null;
  fairUse: number | null;
  features: string[];
};

export type Category = { id: string; name: string; minDiscount: number; maxDiscount: number };

export function recommendedPackage(need: number) {
  return need <= 25 ? 'm-starter' : need <= 100 ? 'm-business' : 'm-premium';
}

/** Seeded `categories` rows (the merchant's category is fixed at registration). */
export const CATEGORY_NAMES: Record<string, string> = {
  mobiles: 'موبايلات',
  electronics: 'إلكترونيات',
  kitchen: 'مطبخ وبيت',
  women: 'أزياء حريمي',
  men: 'أزياء رجالي',
  beauty: 'جمال وعناية',
  market: 'سوبرماركت',
  toys: 'ألعاب أطفال',
};

const unsplash = (id: string, extra = '') =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80${extra}`;

const CATEGORY_PHOTO: Record<string, string> = {
  mobiles: '1511707171634-5f897ff02aa9',
  electronics: '1505740420928-5e560c06d30e',
  kitchen: '1556910103-1c02745aae4d',
  men: '1490114538077-0a7f8cb49891',
  beauty: '1596462502278-27bfdc403348',
  market: '1542838132-92c53300491e',
  toys: '1558060370-d644479cb6f7',
};

/** Simulated upload: each tap on a photo slot "uploads" the next demo photo for the merchant's category. */
export function demoPhotos(cat: string): string[] {
  if (cat === 'women')
    return [
      '1590874103328-eac38a683ce7',
      '1566150905458-1bf1fc113f0d',
      '1594223274512-ad4803739b7c',
      '1584917865442-de89df76afd3',
    ].map((id) => unsplash(id));
  const id = CATEGORY_PHOTO[cat] ?? CATEGORY_PHOTO.market;
  return ['', '&crop=entropy', '&crop=top', '&crop=bottom'].map((x) => unsplash(id, x));
}

/** Prototype `fpfill`: the ready-made example product. */
export const FIRST_PRODUCT_EXAMPLE = {
  name: 'شنطة كروشيه قطن يدوي - بيج',
  price: '450',
  discount: '10',
  old: '',
  stock: '12',
  weight: '0.4',
  length: '32',
  width: '28',
  height: '6',
  desc: 'شنطة كتف كروشيه شغل يدوي من خيط قطن مصري، مقاس 30×25 سم، مبطّنة من جوه وليها سوستة. متاحة بيج وأسود.',
};

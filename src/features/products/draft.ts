import { MIN_PHOTOS } from '@/features/products/photos';
import { discountHint, type DiscountLimits } from '@/lib/commission';

export type ProductDraft = {
  name: string;
  price: string;
  discount: string;
  old: string;
  stock: string;
  desc: string;
  photos: string[];
  weight: string;
  length: string;
  width: string;
  height: string;
  shipType: 'standard' | 'bulky';
};

export const EMPTY_DRAFT: ProductDraft = {
  name: '',
  price: '',
  discount: '',
  old: '',
  stock: '',
  desc: '',
  photos: [],
  weight: '',
  length: '',
  width: '',
  height: '',
  shipType: 'standard',
};

const positive = (v: string) => Number(v) > 0;

/** The checklist shown next to the form; every item must pass before sending. */
export function draftChecks(d: ProductDraft, limits: DiscountLimits | null): [boolean, string][] {
  const discount = d.discount === '' ? null : Number(d.discount);
  return [
    [d.name.trim().length >= 15, 'اسم واضح (15 حرف على الأقل)'],
    [d.photos.length >= MIN_PHOTOS, `${MIN_PHOTOS} صور على الأقل (${d.photos.length}/${MIN_PHOTOS})`],
    [positive(d.price), 'سعر البيع'],
    [
      discount != null && !discountHint(discount, limits),
      limits ? `خصم بياعين من ${limits.min}% لـ ${limits.max}%` : 'خصم بياعين',
    ],
    [d.old === '' || Number(d.old) > Number(d.price), 'السعر قبل الخصم أكبر من سعر البيع (لو كتبته)'],
    [positive(d.stock), 'كمية في المخزون'],
    [positive(d.weight) && positive(d.length) && positive(d.width) && positive(d.height), 'الوزن والمقاسات للشحن'],
    [d.desc.trim().length >= 40, 'وصف فيه الخامة والمقاس (40 حرف على الأقل)'],
  ];
}


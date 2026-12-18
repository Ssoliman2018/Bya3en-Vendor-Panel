/**
 * One discount per product (Phase 0 decision): the merchant gives Bayya3een a
 * discount % inside the category's limits and gets price × (1 − discount).
 */
export type DiscountLimits = { min: number; max: number };

export function merchantGets(price: number, discount: number): number {
  return Math.round(price * (100 - discount)) / 100;
}

export function discountHint(discount: number | null, limits: DiscountLimits | null): string | null {
  if (discount == null || !limits) return null;
  if (discount < limits.min || discount > limits.max) return `الخصم في القسم ده لازم يكون من ${limits.min}% لـ ${limits.max}%`;
  return null;
}

/** Keeps digits and one decimal point, two decimals at most ("12.5"). */
export function decimalInput(v: string): string {
  const [whole, ...rest] = v.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
}

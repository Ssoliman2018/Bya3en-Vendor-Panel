import type { PillColor } from '@/components/ui';
import type { PayMethod } from '@/features/onboarding/constants';
import { daysBetween, parseDay } from '@/lib/format';
import { getSupabaseBrowser } from '@/lib/supabase';

export type ItemStatus =
  'new' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'refunded';

export type DashProduct = {
  id: string;
  name: string;
  category: string;
  categoryName: string | null;
  price: number;
  sellerPrice: number | null;
  discount: number | null;
  old: number | null;
  stock: number;
  rate: number | null;
  status: 'draft' | 'under_review' | 'live' | 'rejected' | 'hidden';
  paused: boolean;
  code: string | null;
  submittedAt: string | null;
  note: string | null;
  photo: string | null;
  hiddenReason: string | null;
};

export type DashItem = {
  id: string;
  order: string;
  date: string;
  productId: string | null;
  name: string;
  options: string | null;
  qty: number;
  /** What the customer paid per piece. */
  price: number;
  /** What the merchant gets per piece: price after the merchant's Bayya3een discount. */
  sellerPrice: number;
  returnedQty: number;
  status: ItemStatus;
  orderStatus: ItemStatus;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  courier: string | null;
  tracking: string | null;
  customer: string;
  gov: string;
  /** Other sellers in the same order (prototype "طلب مشترك"). */
  others: number;
};

export type DashPackage = {
  id: string;
  name: string;
  ar: string;
  price: number;
  days: number;
  limit: number | null;
  fair: number | null;
  features: string[];
};

export type DashSubscription = {
  id: string;
  code: string;
  packageId: string;
  name: string;
  price: number;
  days: number;
  limit: number | null;
  features: string[];
  status: 'active' | 'cancelled' | 'expired';
  autoRenew: boolean;
  startsAt: string;
  endsAt: string;
  scheduled: string | null;
  legacy: boolean;
  history: { d: string; what: string; pkg: string; amount: number }[];
};

export type Dash = {
  today: string;
  merchant: {
    id: string;
    store: string;
    legal: string | null;
    contact: string | null;
    kind: 'ind' | 'co' | null;
    cr: string | null;
    city: string | null;
    category: string | null;
    fee: number;
    status: 'pending' | 'active' | 'suspended' | 'rejected';
    rejection: string | null;
  };
  policy: {
    expiry: 'keep' | 'grace_then_hide' | 'hide_now';
    grace: number;
    reminders: number[];
  };
  subscription: DashSubscription | null;
  packages: DashPackage[];
  categories: { id: string; name: string; minDiscount: number; maxDiscount: number }[];
  products: DashProduct[];
  items: DashItem[];
  settlements: {
    code: string;
    period: string;
    gross: number;
    fee: number;
    refund: number;
    net: number;
    status: 'due' | 'paid';
    settledAt: string | null;
    /** Transfer reference once paid. */
    reference: string | null;
    /** Prototype demo settlement (not in the ledger). */
    legacy: boolean;
  }[];
  /** From the ledger: ready = next settlement, waiting = still in the return window, due = prepared, not paid. */
  payout: {
    ready: number;
    waiting: number;
    due: number;
    paid: number;
    held: boolean;
    windowDays: number;
    method: 'ip' | 'wallet' | 'bank' | null;
    account: string | null;
  };
  payments: {
    invoice: string;
    pkg: string;
    kind: 'new' | 'renewal' | 'upgrade';
    amount: number;
    /** `launch_offer`: free first subscription (launch offer), not a real method. */
    method: PayMethod | 'launch_offer';
    status: 'paid' | 'refunded';
    date: string;
  }[];
};

export type Account = {
  id: string;
  store: string;
  status: string;
  packageName: string | null;
  endsAt: string | null;
};

/** numeric columns arrive as strings from PostgREST's jsonb; normalise them once. */
const num = (v: unknown) => (v == null ? null : Number(v));

function normalise(d: Dash): Dash {
  return {
    ...d,
    merchant: { ...d.merchant, fee: Number(d.merchant.fee) },
    subscription: d.subscription
      ? {
          ...d.subscription,
          price: Number(d.subscription.price),
          history: d.subscription.history.map((h) => ({
            ...h,
            amount: Number(h.amount),
          })),
        }
      : null,
    packages: d.packages.map((p) => ({ ...p, price: Number(p.price) })),
    categories: d.categories.map((c) => ({
      ...c,
      minDiscount: Number(c.minDiscount),
      maxDiscount: Number(c.maxDiscount),
    })),
    products: d.products.map((p) => ({
      ...p,
      price: Number(p.price),
      sellerPrice: num(p.sellerPrice),
      discount: num(p.discount),
      old: num(p.old),
      rate: num(p.rate),
    })),
    items: d.items.map((i) => ({
      ...i,
      price: Number(i.price),
      sellerPrice: Number(i.sellerPrice),
      returnedQty: Number(i.returnedQty ?? 0),
    })),
    settlements: d.settlements.map((s) => ({
      ...s,
      gross: Number(s.gross),
      fee: Number(s.fee),
      refund: Number(s.refund),
      net: Number(s.net),
    })),
    payments: d.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    payout: {
      ...d.payout,
      ready: Number(d.payout?.ready ?? 0),
      waiting: Number(d.payout?.waiting ?? 0),
      due: Number(d.payout?.due ?? 0),
      paid: Number(d.payout?.paid ?? 0),
      held: Boolean(d.payout?.held),
      windowDays: Number(d.payout?.windowDays ?? 14),
    },
  };
}

export async function fetchDashboard(merchantId: string): Promise<Dash> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_dashboard', {
    p_merchant: merchantId,
  });
  if (error) throw error;
  return normalise(data as Dash);
}

export async function fetchAccounts(): Promise<Account[]> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_accounts');
  if (error) throw error;
  return (
    data as {
      id: string;
      store_name: string;
      status: string;
      package_name: string | null;
      ends_at: string | null;
    }[]
  ).map((r) => ({
    id: r.id,
    store: r.store_name,
    status: r.status,
    packageName: r.package_name,
    endsAt: r.ends_at,
  }));
}

export async function updateProduct(
  merchantId: string,
  productId: string,
  patch: { price?: number; discount?: number; stock?: number; paused?: boolean },
) {
  const { error } = await getSupabaseBrowser().rpc('merchant_update_product', {
    p_merchant: merchantId,
    p_product: productId,
    p_price: patch.price ?? null,
    p_discount_pct: patch.discount ?? null,
    p_stock: patch.stock ?? null,
    p_paused: patch.paused ?? null,
  });
  if (error) throw error;
}

export async function setItemStatus(merchantId: string, itemId: string, status: ItemStatus) {
  const { error } = await getSupabaseBrowser().rpc('merchant_set_item_status', {
    p_merchant: merchantId,
    p_item: itemId,
    p_status: status,
  });
  if (error) throw error;
}

export type CheckoutMode = 'new' | 'renew' | 'upgrade';

export async function checkout(
  merchantId: string,
  pkg: string,
  mode: CheckoutMode,
  method: PayMethod,
  promo: string | null,
  expectFree = false,
) {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_checkout', {
    p_merchant: merchantId,
    p_package: pkg,
    p_mode: mode,
    p_method: method,
    p_promo: promo,
    p_expect_free: expectFree,
  });
  if (error) throw error;
  const r = (
    data as {
      invoice_code: string;
      package_name: string;
      amount_egp: number;
      ends_at: string;
    }[]
  )[0];
  return {
    invoice: r.invoice_code,
    packageName: r.package_name,
    amount: Number(r.amount_egp),
    endsAt: r.ends_at,
  };
}

export type SubAction =
  'auto_on' | 'auto_off' | 'schedule' | 'cancel_schedule' | 'test_soon' | 'test_grace' | 'test_expired';

export async function subscriptionAction(merchantId: string, action: SubAction, pkg?: string) {
  const { error } = await getSupabaseBrowser().rpc('merchant_subscription_action', {
    p_merchant: merchantId,
    p_action: action,
    p_package: pkg ?? null,
  });
  if (error) throw error;
}

// ---------------------------------------------------------------------------------------------------------------
// Derived state — prototype `BY.subs` / `BY.fin` helpers over the dashboard payload.
// ---------------------------------------------------------------------------------------------------------------

export const ITEM_ST: Record<ItemStatus, string> = {
  new: 'مستني الدفع',
  confirmed: 'محتاج تجهيز',
  processing: 'جاهز للشحن',
  shipped: 'اتشحن',
  delivered: 'اتسلّم',
  cancelled: 'ملغي',
  returned: 'مرتجع',
  refunded: 'اترد',
};

export const ITEM_COLOR: Record<ItemStatus, PillColor> = {
  new: 'blue',
  confirmed: 'blue',
  processing: 'amber',
  shipped: 'violet',
  delivered: 'green',
  cancelled: 'gray',
  returned: 'red',
  refunded: 'red',
};

/**
 * The merchant's one step: pack the item for the courier. Payment is confirmed by Bayya3een before the merchant
 * sees the order; shipping (waybill) and delivery are recorded by the team.
 */
export const NEXT_STEP: Partial<Record<ItemStatus, [ItemStatus, string]>> = {
  confirmed: ['processing', 'جهّزته · جاهز للشحن'],
};

export const OPEN: ItemStatus[] = ['new', 'confirmed', 'processing', 'shipped'];
export const TODO: ItemStatus[] = ['confirmed'];
export const ISSUES: ItemStatus[] = ['cancelled', 'returned', 'refunded'];

export const todayOf = (d: Dash) => parseDay(d.today);

export type SubState = 'active' | 'expiring' | 'expired' | 'none' | 'cancelled';

export function subState(d: Dash): SubState {
  const s = d.subscription;
  if (!s) return 'none';
  if (s.status === 'cancelled') return 'cancelled';
  const left = daysBetween(todayOf(d), parseDay(s.endsAt));
  if (s.status === 'expired' || left < 0) return 'expired';
  return left <= 14 ? 'expiring' : 'active';
}

export const SUB_LABEL: Record<SubState, [string, PillColor, 'check' | 'clock' | 'x' | undefined]> = {
  active: ['نشط', 'green', 'check'],
  expiring: ['قرب ينتهي', 'amber', 'clock'],
  expired: ['منتهي', 'red', 'x'],
  none: ['مفيش اشتراك', 'gray', undefined],
  cancelled: ['ملغي', 'gray', 'x'],
};

export const daysLeft = (d: Dash) => (d.subscription ? daysBetween(todayOf(d), parseDay(d.subscription.endsAt)) : 0);

export function inGrace(d: Dash) {
  if (!d.subscription) return false;
  const since = daysBetween(parseDay(d.subscription.endsAt), todayOf(d));
  return since >= 0 && since <= d.policy.grace;
}

export const live = (d: Dash) => d.products.filter((p) => p.status === 'live' || p.status === 'hidden');

/** Counted against the package limit: published + under review (same rule as `merchant_submit_product`). */
export const usedSlots = (d: Dash) => d.products.filter((p) => p.status !== 'rejected').length;

export const packageLimit = (d: Dash) => {
  const s = d.subscription;
  if (!s) return 0;
  return s.limit ?? d.packages.find((p) => p.id === s.packageId)?.fair ?? null;
};

export type CanPublish = { ok: true; used: number; lim: number | null } | { ok: false; why: string; limit?: boolean };

export function canPublish(d: Dash, own: boolean): CanPublish {
  const st = subState(d);
  if (d.merchant.status !== 'active' && !(d.merchant.status === 'pending' && own))
    return { ok: false, why: 'حساب التاجر مش نشط' };
  if (st === 'expired' || st === 'none' || st === 'cancelled')
    return { ok: false, why: 'محتاج اشتراك نشط عشان تنشر منتجات جديدة' };
  const used = usedSlots(d);
  const lim = packageLimit(d);
  if (lim != null && used >= lim)
    return {
      ok: false,
      why: `وصلت للحد الأقصى في باقتك (${used}/${lim}). رقّي الباقة عشان تضيف أكتر.`,
      limit: true,
    };
  return { ok: true, used, lim };
}

/** Price edits stop once the subscription has expired; stock and availability stay editable. */
export const canEditPrice = (d: Dash) => d.merchant.status === 'active' && subState(d) !== 'expired';

export function prorate(d: Dash, pkg: DashPackage) {
  const s = d.subscription;
  if (!s) return pkg.price;
  return Math.max(0, Math.round(((pkg.price - s.price) * Math.max(0, daysLeft(d))) / s.days));
}

/** What the merchant gets for a line: seller price × pieces not returned. */
export const lineNet = (_d: Dash, i: DashItem) => Math.round(i.sellerPrice * Math.max(0, i.qty - i.returnedQty) * 100) / 100;

/**
 * The merchant's money, from the ledger: `due` prepared and waiting for the transfer, `open` ready for the next
 * Saturday settlement, `waiting` delivered but still in the return window, `pend` orders not delivered yet.
 */
export function balance(d: Dash) {
  const { due, ready: open, waiting } = d.payout;
  const pend = d.items.filter((i) => OPEN.includes(i.status)).reduce((a, i) => a + lineNet(d, i), 0);
  return { due, open, waiting, pend, total: due + open };
}

/** The Bayya3een discount range across the merchant's published products, e.g. "10%" or "8–12.5%". */
export function discountRange(d: Dash) {
  const ds = live(d)
    .map((p) => p.discount)
    .filter((x): x is number => typeof x === 'number' && !Number.isNaN(x));
  if (!ds.length) return '—';
  const lo = Math.min(...ds);
  const hi = Math.max(...ds);
  return lo === hi ? `${lo}%` : `${lo}–${hi}%`;
}

/** Items in the last 21 days that count as sales. */
export function salesItems(d: Dash) {
  const from = todayOf(d);
  from.setDate(from.getDate() - 20);
  return d.items.filter((i) => !ISSUES.includes(i.status) && new Date(i.date) >= from);
}

export function nextPackage(d: Dash) {
  const s = d.subscription;
  if (!s) return null;
  return d.packages.filter((p) => p.price > s.price).sort((a, b) => a.price - b.price)[0] ?? null;
}

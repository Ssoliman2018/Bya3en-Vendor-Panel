'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { Icon } from '@/components/Icon';
import { Modal, type ModalSpec, useToast } from '@/components/ui';
import {
  type Account,
  type CheckoutMode,
  type Dash,
  daysLeft,
  fetchAccounts,
  fetchDashboard,
  inGrace,
  subState,
  TODO,
} from '@/features/dashboard/data';
import { MerchantShell, type MerchantPage } from '@/features/dashboard/MerchantShell';
import { fetchReviewStatus } from '@/features/onboarding/api';
import { type OnboardingState, useOnboarding, useOnboardingHydrated } from '@/features/onboarding/store';
import { dShort, parseDay } from '@/lib/format';

const ROUTES: Record<MerchantPage, string> = {
  home: '/dashboard',
  products: '/dashboard/products',
  orders: '/dashboard/orders',
  reports: '/dashboard/reports',
  fees: '/dashboard/fees',
  sub: '/dashboard/subscription',
  checkout: '/dashboard/checkout',
  first: '/dashboard/first-product',
  review: '/dashboard/review',
};

const POLL_MS = 8000;

export type CheckoutIntent = { key: number; pkg: string; mode: CheckoutMode };

type MerchantCtx = {
  /** False until localStorage is read, a registered merchant is confirmed and its dashboard is loaded. */
  ready: boolean;
  state: OnboardingState;
  dash: Dash;
  merchantId: string;
  /** The merchant registered in this browser (onboarding journey) vs. a demo merchant from the picker. */
  own: boolean;
  go: (p: MerchantPage) => void;
  toast: (msg: string) => void;
  modal: (spec: ModalSpec | null) => void;
  refresh: () => Promise<void>;
  refreshReview: () => Promise<void>;
  checkoutIntent: CheckoutIntent | null;
  startCheckout: (pkg: string, mode: CheckoutMode) => void;
  renewNow: () => void;
};

const Ctx = createContext<MerchantCtx | null>(null);

export function useMerchant() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useMerchant must be used inside MerchantFrame');
  return ctx;
}

/** New merchants go through the guided first product until it has been sent and not rejected. */
export function canAddFirstProduct(s: OnboardingState) {
  return !s.submission || s.review?.productStatus === 'rejected';
}

function pageFor(path: string): MerchantPage {
  const hit = (Object.entries(ROUTES) as [MerchantPage, string][])
    .filter(([k]) => k !== 'home')
    .find(([, r]) => path.startsWith(r));
  return hit ? hit[0] : 'home';
}

/** Prototype `banner()`: account / subscription state above every page. */
function Banner({
  dash,
  own,
  go,
  renewNow,
}: {
  dash: Dash;
  own: boolean;
  go: MerchantCtx['go'];
  renewNow: () => void;
}) {
  const m = dash.merchant;
  const s = dash.subscription;
  const st = subState(dash);
  if (m.status === 'pending' && own)
    return (
      <div className="note warn" style={{ marginBottom: 14 }}>
        <Icon name="clock" /> <b>حسابك بيتراجع من بياعين.</b> اشتراكك {s ? 'نشط' : 'لسه ماتدفعش'} · تقدر تجهّز منتجاتك
        وتبعتها للمراجعة، وهتتنشر بعد توثيق الحساب.{' '}
        <button type="button" className="wb g sm" onClick={() => go('review')}>
          حالة التحقق
        </button>
      </div>
    );
  if (m.status === 'pending')
    return (
      <div className="note warn" style={{ marginBottom: 14 }}>
        <Icon name="clock" /> طلب التسجيل بتاعك لسه بيتراجع من فريق بياعين. هنبلغك أول ما يتوافق عليه.
      </div>
    );
  if (m.status === 'suspended')
    return (
      <div className="note err" style={{ marginBottom: 14 }}>
        <b>حسابك موقوف:</b> {m.rejection ?? 'تواصل مع الدعم'}. منتجاتك مخفية. طلباتك المفتوحة وتسوياتك المستحقة متاحة.
      </div>
    );
  if (st === 'none')
    return (
      <div className="note info" style={{ marginBottom: 14 }}>
        <b>حسابك اتوافق عليه 🎉</b> اختار باقة عشان تبدأ تنشر منتجاتك.{' '}
        <button type="button" className="wb p sm" onClick={() => go('sub')}>
          اختار باقة
        </button>
      </div>
    );
  if (st === 'expired' && s) {
    const end = parseDay(s.endsAt);
    const graceEnd = new Date(end);
    graceEnd.setDate(graceEnd.getDate() + dash.policy.grace);
    return (
      <div className="note err" style={{ marginBottom: 14 }}>
        <b>
          اشتراكك انتهى <span className="num">{dShort(end)}</span>.
        </b>{' '}
        مش هتقدر تنشر منتجات جديدة.{' '}
        {dash.policy.expiry === 'keep'
          ? 'منتجاتك الحالية لسه ظاهرة.'
          : dash.policy.expiry === 'grace_then_hide' && inGrace(dash)
            ? `منتجاتك لسه ظاهرة في فترة السماح (لحد ${dShort(graceEnd)}).`
            : 'منتجاتك الحالية مخفية عن العملاء حسب سياسة بياعين (مش ممسوحة).'}{' '}
        طلباتك وتسوياتك متاحة عادي.{' '}
        <button type="button" className="wb o sm" onClick={renewNow}>
          <Icon name="refund" />
          جدّد دلوقتي
        </button>
      </div>
    );
  }
  if (st === 'expiring' && s)
    return (
      <div className="note warn" style={{ marginBottom: 14 }}>
        <Icon name="clock" />{' '}
        <b>
          اشتراكك ({s.name}) بيخلص بعد <span className="num">{daysLeft(dash)}</span> يوم
        </b>{' '}
        · <span className="num">{dShort(parseDay(s.endsAt))}</span>. جدّد عشان منتجاتك ماتتخفيش.{' '}
        <button type="button" className="wb o sm" onClick={renewNow}>
          جدّد
        </button>
      </div>
    );
  return null;
}

/** Prototype `MERCHANT` surface: shell, guard, live dashboard data for the selected merchant. */
export function MerchantFrame({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const hydrated = useOnboardingHydrated();
  const state = useOnboarding();
  const [toastNode, toast] = useToast();
  const [modalSpec, setModal] = useState<ModalSpec | null>(null);
  const [dash, setDash] = useState<Dash | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [checkoutIntent, setCheckoutIntent] = useState<CheckoutIntent | null>(null);
  const ownId = state.merchant?.id;
  const registered = hydrated && state.inDash && !!ownId;
  const merchantId = state.acting ?? ownId ?? null;
  const own = merchantId === ownId;

  useEffect(() => {
    if (hydrated && !(state.inDash && ownId)) router.replace('/onboarding');
  }, [hydrated, state.inDash, ownId, router]);

  const refresh = useCallback(async () => {
    if (!merchantId) return;
    try {
      const d = await fetchDashboard(merchantId);
      if (useOnboarding.getState().acting === (merchantId === ownId ? null : merchantId)) setDash(d);
    } catch (e) {
      if (e && typeof e === 'object' && 'message' in e && e.message === 'invalid_merchant') {
        const st = useOnboarding.getState();
        if (merchantId === ownId) st.reset();
        else if (st.acting === merchantId) st.set({ acting: null });
      }
      // Otherwise keep the last snapshot; the next poll retries.
    }
  }, [merchantId, ownId]);

  const refreshReview = useCallback(async () => {
    if (!ownId) return;
    try {
      const review = await fetchReviewStatus(ownId);
      const { submission, set } = useOnboarding.getState();
      set({
        review,
        submission:
          submission ??
          (review.productId && review.code && review.submittedAt
            ? {
                id: review.productId,
                code: review.code,
                submittedAt: review.submittedAt,
              }
            : null),
      });
    } catch {
      // Keep the last known status; the next poll retries.
    }
  }, [ownId]);

  useEffect(() => {
    if (!registered) return;
    void fetchAccounts()
      .then(setAccounts)
      .catch(() => setAccounts([]));
  }, [registered]);

  useEffect(() => {
    if (!registered) return;
    const tick = () => {
      void refresh();
      void refreshReview();
    };
    tick();
    const timer = setInterval(tick, POLL_MS);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', tick);
    };
  }, [registered, refresh, refreshReview]);

  const go = useCallback(
    (p: MerchantPage) => {
      setModal(null);
      router.push(ROUTES[p]);
    },
    [router],
  );

  const startCheckout = useCallback(
    (pkg: string, mode: CheckoutMode) => {
      setCheckoutIntent({ key: Date.now(), pkg, mode });
      go('checkout');
    },
    [go],
  );

  const renewNow = useCallback(() => {
    const s = dash?.subscription;
    if (s) startCheckout(s.packageId, 'renew');
    else go('sub');
  }, [dash, startCheckout, go]);

  const pick = (id: string) => {
    useOnboarding.getState().set({ acting: id === ownId ? null : id });
    setDash(null);
    setCheckoutIntent(null);
    go('home');
  };

  const ready = registered && !!dash && dash.merchant.id === merchantId;
  const page = pageFor(path);
  const st = ready ? subState(dash) : 'active';
  const pend = ready ? dash.items.filter((i) => TODO.includes(i.status)).length : 0;

  const options = useMemo<[string, string][]>(() => {
    if (!ownId) return [];
    const label = (a: Account) =>
      `${a.store} · ${
        a.status === 'suspended'
          ? 'موقوف'
          : !a.packageName
            ? 'مفيش اشتراك'
            : a.endsAt && parseDay(a.endsAt) < new Date(new Date().setHours(0, 0, 0, 0))
              ? 'اشتراك منتهي'
              : a.packageName
      }`;
    return [
      [ownId, `حسابي · ${state.biz.store}`],
      ...accounts.filter((a) => a.id !== ownId).map((a): [string, string] => [a.id, label(a)]),
    ];
  }, [accounts, ownId, state.biz.store]);

  return (
    <Ctx.Provider
      value={{
        ready,
        state,
        dash: dash as Dash,
        merchantId: merchantId ?? '',
        own,
        go,
        toast,
        modal: setModal,
        refresh,
        refreshReview,
        checkoutIntent,
        startCheckout,
        renewNow,
      }}>
      <MerchantShell
        page={page}
        storeName={ready ? dash.merchant.store : state.biz.store}
        onNavigate={go}
        picker={options.length > 1 && merchantId ? { value: merchantId, options, onChange: pick } : null}
        badges={{
          orders: pend || undefined,
          sub: ready && ['expiring', 'expired', 'none'].includes(st) ? '!' : undefined,
        }}
        overlay={
          <>
            <Modal spec={modalSpec} onClose={() => setModal(null)} />
            {toastNode}
          </>
        }>
        {ready ? <Banner dash={dash} own={own} go={go} renewNow={renewNow} /> : null}
        {children}
      </MerchantShell>
    </Ctx.Provider>
  );
}

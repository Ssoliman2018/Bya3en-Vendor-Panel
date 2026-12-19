'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { Icon } from '@/components/Icon';
import { Modal, type ModalSpec, useToast } from '@/components/ui';
import {
  type CheckoutMode,
  type Dash,
  daysLeft,
  fetchDashboard,
  inGrace,
  subState,
  TODO,
} from '@/features/dashboard/data';
import { MerchantShell, type MerchantPage } from '@/features/dashboard/MerchantShell';
import { fetchReviewStatus } from '@/features/onboarding/api';
import {
  claimOnboarding,
  type OnboardingState,
  useOnboarding,
  useOnboardingHydrated,
} from '@/features/onboarding/store';
import { fetchCurrentMerchantId, getSession, signOutMerchant } from '@/lib/auth';
import { dShort, parseDay } from '@/lib/format';

const ROUTES: Record<MerchantPage, string> = {
  home: '/dashboard',
  products: '/dashboard/products',
  orders: '/dashboard/orders',
  reports: '/dashboard/reports',
  fees: '/dashboard/fees',
  documents: '/dashboard/documents',
  sub: '/dashboard/subscription',
  checkout: '/dashboard/checkout',
  first: '/dashboard/first-product',
  review: '/dashboard/review',
};

const POLL_MS = 8000;
const DEMO_PICKER = process.env.NEXT_PUBLIC_DEMO_PICKER === 'true';

export type CheckoutIntent = { key: number; pkg: string; mode: CheckoutMode };

type MerchantCtx = {
  /** False until session + merchant dashboard are loaded. */
  ready: boolean;
  state: OnboardingState;
  dash: Dash;
  merchantId: string;
  /** Always true in production (no acting-as demo). */
  own: boolean;
  go: (p: MerchantPage) => void;
  toast: (msg: string) => void;
  modal: (spec: ModalSpec | null) => void;
  refresh: () => Promise<void>;
  refreshReview: () => Promise<void>;
  checkoutIntent: CheckoutIntent | null;
  startCheckout: (pkg: string, mode: CheckoutMode) => void;
  renewNow: () => void;
  signOut: () => Promise<void>;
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

/** Authenticated merchant dashboard: session required; identity from auth.uid(). */
export function MerchantFrame({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const hydrated = useOnboardingHydrated();
  const state = useOnboarding();
  const [toastNode, toast] = useToast();
  const [modalSpec, setModal] = useState<ModalSpec | null>(null);
  const [dash, setDash] = useState<Dash | null>(null);
  const [checkoutIntent, setCheckoutIntent] = useState<CheckoutIntent | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [merchantId, setMerchantId] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      const session = await getSession();
      if (cancelled) return;
      if (!session) {
        router.replace('/login');
        return;
      }
      claimOnboarding(session.user.email);
      try {
        const id = await fetchCurrentMerchantId();
        if (cancelled) return;
        if (!id) {
          // Signed in but no merchant row yet — continue onboarding.
          useOnboarding.getState().set({ inDash: false });
          router.replace('/onboarding');
          return;
        }
        const st = useOnboarding.getState();
        if (!st.merchant || st.merchant.id !== id) {
          st.set({
            merchant: { id, fee: st.merchant?.fee ?? 0 },
            inDash: true,
            acting: null,
          });
        } else if (!st.inDash) {
          st.set({ inDash: true, acting: null });
        }
        setMerchantId(id);
        setAuthReady(true);
      } catch {
        if (!cancelled) router.replace('/login');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, router]);

  const refresh = useCallback(async () => {
    if (!merchantId) return;
    try {
      const d = await fetchDashboard(merchantId);
      setDash(d);
      const fee = Number(d.merchant.fee);
      const st = useOnboarding.getState();
      if (!st.merchant || st.merchant.id !== d.merchant.id || st.merchant.fee !== fee) {
        st.set({ merchant: { id: d.merchant.id, fee }, biz: { ...st.biz, store: d.merchant.store } });
      }
    } catch (e) {
      if (e && typeof e === 'object' && 'message' in e) {
        const msg = String(e.message);
        if (msg === 'not_authenticated' || msg === 'not_a_merchant' || msg === 'invalid_merchant') {
          useOnboarding.getState().reset();
          await signOutMerchant();
          router.replace('/login');
        }
      }
    }
  }, [merchantId, router]);

  const refreshReview = useCallback(async () => {
    if (!merchantId) return;
    try {
      const review = await fetchReviewStatus(merchantId);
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
  }, [merchantId]);

  useEffect(() => {
    if (!authReady || !merchantId) return;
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
  }, [authReady, merchantId, refresh, refreshReview]);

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

  const signOut = useCallback(async () => {
    useOnboarding.getState().reset();
    await signOutMerchant();
    // Again after the sign-out: a dashboard refresh may have written this merchant back meanwhile.
    useOnboarding.getState().reset();
    router.replace('/login');
  }, [router]);

  const ready = authReady && !!dash && !!merchantId && dash.merchant.id === merchantId;
  const page = pageFor(path);
  const st = ready ? subState(dash) : 'active';
  const pend = ready ? dash.items.filter((i) => TODO.includes(i.status)).length : 0;

  // Demo picker intentionally disabled in production (RPC ignores client merchant id).
  void DEMO_PICKER;

  return (
    <Ctx.Provider
      value={{
        ready,
        state,
        dash: dash as Dash,
        merchantId: merchantId ?? '',
        own: true,
        go,
        toast,
        modal: setModal,
        refresh,
        refreshReview,
        checkoutIntent,
        startCheckout,
        renewNow,
        signOut,
      }}>
      <MerchantShell
        page={page}
        storeName={ready ? dash.merchant.store : state.biz.store}
        onNavigate={go}
        picker={null}
        onSignOut={() => void signOut()}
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
        {ready ? <Banner dash={dash} own go={go} renewNow={renewNow} /> : null}
        {children}
      </MerchantShell>
    </Ctx.Provider>
  );
}

'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PayMethod } from '@/features/onboarding/constants';

export type DocKey = 'nid' | 'tax' | 'cr';

export type Subscription = {
  invoice: string;
  code: string;
  packageName: string;
  amount: number;
  limit: number | null;
  startsAt: string;
  endsAt: string;
};

/** Prototype onboarding state `O` (prefilled with the prototype's demo merchant, like the design). */
const initial = {
  step: 1 as 1 | 2 | 3 | 4 | 5,
  inDash: false,
  acct: {
    name: 'منى عادل',
    phone: '01012345678',
    email: 'mona@hakawy-handmade.eg',
    pw: '',
    otpSent: false,
    verified: false,
    terms: false,
  },
  biz: {
    store: 'حكاوي هاند ميد',
    kind: 'ind' as 'ind' | 'co',
    nid: '',
    tax: '',
    cr: '',
    cat: 'women',
    gov: 'الجيزة',
    area: 'الدقي',
    addr: '12 ش التحرير، الدقي',
    payout: 'ip' as 'ip' | 'bank',
    acct: 'hakawy@instapay',
  },
  docs: { nid: null, tax: null, cr: null } as Record<DocKey, string | null>,
  need: 20,
  pkg: 'm-starter',
  pkgChosen: false,
  method: 'vf' as PayMethod,
  promo: '',
  merchant: null as { id: string; fee: number } | null,
  sub: null as Subscription | null,
  fp: { name: '', price: '', sellerPrice: '', old: '', stock: '', desc: '', photos: 0 },
  submission: null as Submission | null,
  review: null as ReviewStatus | null,
  /** Prototype "جرّب كتاجر (محاكاة)": another merchant's dashboard; null = the merchant registered here. */
  acting: null as string | null,
};

export type Submission = { id: string; code: string; submittedAt: string };

/** `merchant_review_status()` — merchant verification + the latest submitted product. */
export type ReviewStatus = {
  merchantStatus: 'pending' | 'active' | 'suspended' | 'rejected';
  merchantRejection: string | null;
  productId: string | null;
  code: string | null;
  name: string | null;
  categoryName: string | null;
  productStatus: 'draft' | 'under_review' | 'live' | 'rejected' | 'hidden' | null;
  rejectionReason: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  liveCount: number;
};

export type OnboardingState = typeof initial;
type Acct = OnboardingState['acct'];
type Biz = OnboardingState['biz'];
export type FirstProduct = OnboardingState['fp'];

type Actions = {
  set: (patch: Partial<OnboardingState>) => void;
  setAcct: (patch: Partial<Acct>) => void;
  setBiz: (patch: Partial<Biz>) => void;
  setFp: (patch: Partial<FirstProduct>) => void;
  toggleDoc: (k: DocKey) => void;
  reset: () => void;
};

const DOC_FILES: Record<DocKey, string> = {
  nid: 'national-id.jpg',
  tax: 'tax-card.pdf',
  cr: 'commercial-register.pdf',
};

export const useOnboarding = create<OnboardingState & Actions>()(
  persist(
    (set) => ({
      ...initial,
      set: (patch) => set(patch),
      setAcct: (patch) => set((s) => ({ acct: { ...s.acct, ...patch } })),
      setBiz: (patch) => set((s) => ({ biz: { ...s.biz, ...patch } })),
      setFp: (patch) => set((s) => ({ fp: { ...s.fp, ...patch } })),
      toggleDoc: (k) =>
        set((s) => ({
          docs: { ...s.docs, [k]: s.docs[k] ? null : DOC_FILES[k] },
        })),
      reset: () => set(initial),
    }),
    {
      name: 'bayya3een-merchant-onboarding',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s): OnboardingState => ({
        step: s.step,
        inDash: s.inDash,
        acct: { ...s.acct, pw: '' },
        biz: s.biz,
        docs: s.docs,
        need: s.need,
        pkg: s.pkg,
        pkgChosen: s.pkgChosen,
        method: s.method,
        promo: s.promo,
        merchant: s.merchant,
        sub: s.sub,
        fp: s.fp,
        submission: s.submission,
        review: s.review,
        acting: s.acting,
      }),
    },
  ),
);

const subscribeHydration = (cb: () => void) => useOnboarding.persist.onFinishHydration(cb);

/** True once localStorage has been read on the client (server render and first paint use the defaults). */
export function useOnboardingHydrated() {
  return useSyncExternalStore(
    subscribeHydration,
    () => useOnboarding.persist.hasHydrated(),
    () => false,
  );
}

if (typeof window !== 'undefined') void useOnboarding.persist.rehydrate();

/** Published = the product is approved and the merchant account is verified. */
export function isPublished(r: ReviewStatus | null) {
  return r?.productStatus === 'live' && r.merchantStatus === 'active';
}

/** Prototype `progress()`: which of the 8 steps are done. */
export function onboardingProgress(s: OnboardingState) {
  const pub = isPublished(s.review);
  const done = [s.acct.verified, !!s.merchant, s.pkgChosen, !!s.sub, s.inDash, !!s.submission, pub, pub];
  const cur = done.findIndex((x) => !x);
  return { done, cur: cur < 0 ? 8 : cur, n: done.filter(Boolean).length };
}

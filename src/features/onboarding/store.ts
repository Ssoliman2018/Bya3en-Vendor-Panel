'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PayMethod } from '@/features/onboarding/constants';

import { EMPTY_DRAFT, type ProductDraft } from '@/features/products/draft';

/** Documents uploaded at signup; the others come later from «مستنداتي». */
export type DocKey = 'nid_front' | 'nid_back';
export type SignupDoc = { path: string; name: string };

export type Subscription = {
  invoice: string;
  code: string;
  packageName: string;
  amount: number;
  limit: number | null;
  startsAt: string;
  endsAt: string;
  /** Launch offer: the first months are free; it then renews at `renewPrice`. */
  freeTrial?: boolean;
  renewPrice?: number;
};

/** Prototype onboarding state `O` (prefilled with the prototype's demo merchant, like the design). */
const initial = {
  step: 1 as 1 | 2 | 3 | 4 | 5,
  inDash: false,
  /** Lower-cased email of the account this progress belongs to (null until the signup starts). */
  owner: null as string | null,
  acct: {
    name: 'منى عادل',
    phone: '01012345678',
    email: 'mona@hakawy-handmade.eg',
    pw: '',
    otpSent: false,
    verified: false,
    /** Signed up, waiting for the email confirmation link. */
    confirmSent: false,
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
    payout: 'ip' as 'ip' | 'wallet',
    acct: 'hakawy@instapay',
  },
  docs: { nid_front: null, nid_back: null } as Record<DocKey, SignupDoc | null>,
  need: 20,
  pkg: 'm-starter',
  pkgChosen: false,
  method: 'vf' as PayMethod,
  promo: '',
  merchant: null as { id: string; fee: number } | null,
  sub: null as Subscription | null,
  fp: EMPTY_DRAFT as ProductDraft,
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
  setDoc: (k: DocKey, doc: SignupDoc | null) => void;
  reset: () => void;
};

export const useOnboarding = create<OnboardingState & Actions>()(
  persist(
    (set) => ({
      ...initial,
      set: (patch) => set(patch),
      setAcct: (patch) => set((s) => ({ acct: { ...s.acct, ...patch } })),
      setBiz: (patch) => set((s) => ({ biz: { ...s.biz, ...patch } })),
      setFp: (patch) => set((s) => ({ fp: { ...s.fp, ...patch } })),
      setDoc: (k, doc) => set((s) => ({ docs: { ...s.docs, [k]: doc } })),
      reset: () => set(initial),
    }),
    {
      name: 'bayya3een-merchant-onboarding',
      storage: createJSONStorage(() => localStorage),
      // v1: the first product has a discount % and uploaded photo URLs instead of a seller price.
      // v2: real signup documents (national ID front and back), payout by InstaPay or wallet.
      // v3: progress belongs to one account (`owner`); older saved progress has no owner and is treated as foreign.
      version: 3,
      migrate: (persisted, version) => {
        let s = persisted as OnboardingState;
        if (version < 1) s = { ...s, fp: EMPTY_DRAFT };
        if (version < 2) {
          const bank = (s.biz.payout as string) === 'bank';
          s = {
            ...s,
            docs: initial.docs,
            biz: { ...s.biz, payout: bank ? 'ip' : s.biz.payout, acct: bank ? '' : s.biz.acct },
          };
        }
        if (version < 3) s = { ...s, owner: null };
        return s;
      },
      skipHydration: true,
      partialize: (s): OnboardingState => ({
        step: s.step,
        inDash: s.inDash,
        owner: s.owner,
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

/**
 * Make the saved progress belong to `email`. Progress saved for another account on this device (another merchant
 * signed up or signed in here before) is cleared, so nobody sees or continues someone else's signup. What was
 * typed in step 1 is kept.
 */
export function claimOnboarding(email: string | null | undefined) {
  const e = (email ?? '').trim().toLowerCase();
  if (!e) return;
  const s = useOnboarding.getState();
  if (s.owner === e) return;
  const foreign = s.owner !== null || !!s.merchant || !!s.sub || !!s.submission || s.acct.verified;
  if (foreign) {
    const keepAcct = s.acct.email.trim().toLowerCase() === e;
    useOnboarding.setState({
      ...initial,
      owner: e,
      acct: keepAcct ? { ...s.acct, verified: false, otpSent: false, confirmSent: false } : initial.acct,
    });
    return;
  }
  s.set({ owner: e });
}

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

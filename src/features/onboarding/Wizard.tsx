'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { Icon } from '@/components/Icon';
import { PrototypeTag, useToast } from '@/components/ui';
import type { Category, MerchantPackage } from '@/features/onboarding/constants';
import { OnboardingSide, Stepper } from '@/features/onboarding/parts';
import { StepAccount, StepActivated, StepBusiness, StepPackage, StepPayment } from '@/features/onboarding/Steps';
import { claimOnboarding, useOnboarding, useOnboardingHydrated } from '@/features/onboarding/store';
import { getSession, signOutMerchant } from '@/lib/auth';

/** Prototype `MONB.view()`: full-screen wizard for steps 1–5. */
export function Wizard({ packages, categories }: { packages: MerchantPackage[]; categories: Category[] }) {
  const router = useRouter();
  const hydrated = useOnboardingHydrated();
  const state = useOnboarding();
  const [toastNode, toast] = useToast();

  // Signed in as another account than the one this saved progress belongs to: start clean for this account.
  // (Not while a new signup is waiting for its confirmation link: that account has no session yet.)
  useEffect(() => {
    if (!hydrated) return;
    void getSession().then((session) => {
      const { acct } = useOnboarding.getState();
      if (session && !(acct.confirmSent && !acct.verified)) claimOnboarding(session.user.email);
    });
  }, [hydrated]);

  useEffect(() => {
    if (hydrated && state.inDash) router.replace('/dashboard');
  }, [hydrated, state.inDash, router]);

  const restart = async () => {
    if (state.merchant && !window.confirm('هتبدأ تسجيل تاجر جديد من الأول. الطلب اللي اتبعت هيفضل عند الإدارة.'))
      return;
    state.reset();
    const session = await getSession();
    if (session) await signOutMerchant();
  };

  const enter = () => {
    state.set({ inDash: true });
    router.push('/dashboard');
  };

  const body = !hydrated
    ? null
    : {
        1: <StepAccount toast={toast} />,
        2: <StepBusiness toast={toast} categories={categories} />,
        3: <StepPackage packages={packages} />,
        4: <StepPayment toast={toast} packages={packages} />,
        5: <StepActivated onEnter={enter} />,
      }[state.step];

  return (
    <div className="web">
      <div className="onbwrap">
        <header className="onbtop">
          <Image src="/logo.png" alt="بياعين" width={36} height={36} style={{ width: 36, height: 36 }} priority />
          <div>
            <b>انضم لبياعين كتاجر</b>
            <span>Merchant onboarding · PROTOTYPE</span>
          </div>
          <span className="sp" />
          <Link href="/login" className="onbexit" style={{ textDecoration: 'none' }}>
            <Icon name="user" />
            <span style={{ font: '600 12.5px/1 var(--font-arabic)' }}>عندك حساب؟ دخول</span>
          </Link>
          <button type="button" className="onbexit" onClick={() => void restart()}>
            <Icon name="store" />
            <span style={{ font: '600 12.5px/1 var(--font-arabic)' }}>تاجر جديد · ابدأ من الأول</span>
          </button>
          <PrototypeTag />
        </header>
        <div className="onbmain">
          <div className="onbstep">
            <Stepper state={state} now={state.step - 1} />
          </div>
          <div className="onbgrid">
            <section className="onbcard" aria-live="polite">
              {body}
            </section>
            <OnboardingSide state={state} />
          </div>
        </div>
      </div>
      {toastNode}
    </div>
  );
}

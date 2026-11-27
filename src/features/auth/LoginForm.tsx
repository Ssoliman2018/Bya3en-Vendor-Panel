'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { PrototypeTag, useToast } from '@/components/ui';
import { errorMessage } from '@/features/onboarding/api';
import { Field } from '@/features/onboarding/parts';
import { useOnboarding } from '@/features/onboarding/store';
import { fetchCurrentMerchantId, signInMerchant } from '@/lib/auth';

export function LoginForm() {
  const router = useRouter();
  const [toastNode, toast] = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = 'البريد مش صحيح';
    if (password.length < 8) e.pw = 'كلمة السر لازم 8 حروف على الأقل';
    setErr(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      await signInMerchant(email, password);
      const merchantId = await fetchCurrentMerchantId();
      if (!merchantId) {
        toast('الحساب ده لسه مكمّلش تسجيل التاجر');
        router.replace('/onboarding');
        return;
      }
      useOnboarding.getState().set({
        merchant: { id: merchantId, fee: useOnboarding.getState().merchant?.fee ?? 0 },
        inDash: true,
        acting: null,
        acct: {
          ...useOnboarding.getState().acct,
          email: email.trim().toLowerCase(),
          verified: true,
          pw: '',
        },
      });
      router.replace('/dashboard');
    } catch (ex) {
      toast(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="web">
      <div className="onbwrap">
        <header className="onbtop">
          <Image src="/logo.png" alt="بياعين" width={36} height={36} style={{ width: 36, height: 36 }} priority />
          <div>
            <b>دخول التاجر</b>
            <span>Merchant login · Bayya3een</span>
          </div>
          <span className="sp" />
          <PrototypeTag />
        </header>
        <div className="onbmain" style={{ maxWidth: 520, margin: '0 auto' }}>
          <section className="onbcard">
            <div className="onbh">
              <span className="eyebrow">لوحة التاجر</span>
              <h2>سجّل دخولك</h2>
              <p>استخدم البريد وكلمة السر اللي عملتهم وقت التسجيل.</p>
            </div>
            <div className="fgrid">
              <Field
                id="login_email"
                label="البريد الإلكتروني"
                value={email}
                onChange={setEmail}
                error={err.email}
                ltr
                type="email"
              />
              <Field
                id="login_pw"
                label="كلمة السر"
                value={password}
                onChange={setPassword}
                error={err.pw}
                type="password"
              />
            </div>
            <button type="button" className="wb p xl" disabled={busy} onClick={() => void submit()}>
              <Icon name="user" />
              {busy ? 'جاري الدخول…' : 'دخول لوحة التاجر'}
            </button>
            <p style={{ marginTop: 16, font: '500 13px/1.5 var(--font-arabic)', color: 'var(--muted, #64748b)' }}>
              تاجر جديد؟{' '}
              <Link href="/onboarding" className="lnk">
                اعمل حساب
              </Link>
            </p>
          </section>
        </div>
      </div>
      {toastNode}
    </div>
  );
}

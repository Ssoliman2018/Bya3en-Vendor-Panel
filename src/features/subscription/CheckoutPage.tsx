'use client';

import { useEffect, useState } from 'react';

import { Icon } from '@/components/Icon';
import { checkout, type DashPackage, daysLeft, prorate, subState } from '@/features/dashboard/data';
import { type CheckoutIntent, useMerchant } from '@/features/dashboard/MerchantFrame';
import { checkPromo, errorMessage, type PromoCheck } from '@/features/onboarding/api';
import { PAY_METHODS, type PayMethod } from '@/features/onboarding/constants';
import { DateLong } from '@/features/onboarding/parts';
import { useLaunchOffer } from '@/features/onboarding/useLaunchOffer';
import { fmt, parseDay } from '@/lib/format';

const WALLET: Partial<Record<PayMethod, string>> = {
  vf: '010•••••410',
  ip: 'merchant@instapay',
};

type Done = { invoice: string; packageName: string; endsAt: string; amount: number };

function Checkout({ intent }: { intent: CheckoutIntent }) {
  const { dash, merchantId, go, refresh, toast } = useMerchant();
  const [method, setMethod] = useState<PayMethod>('card');
  const [code, setCode] = useState('');
  const [promo, setPromo] = useState<PromoCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const offer = useLaunchOffer();

  const { mode } = intent;
  const s = dash.subscription;
  const target = mode === 'renew' && s ? (s.scheduled ?? s.packageId) : intent.pkg;
  const p: DashPackage | null =
    dash.packages.find((x) => x.id === target) ??
    (mode === 'renew' && s
      ? {
          id: s.packageId,
          name: s.name,
          ar: '',
          price: s.price,
          days: s.days,
          limit: s.limit,
          fair: null,
          features: s.features,
        }
      : null);
  if (!p) return <div className="wc">الباقة دي مش متاحة دلوقتي.</div>;

  const title = mode === 'upgrade' ? 'اتعملت الترقية' : mode === 'renew' ? 'اتجدد اشتراكك' : 'اشتراكك اتفعّل';
  if (done)
    return (
      <div
        className="wc"
        style={{
          maxWidth: 620,
          margin: '0 auto',
          textAlign: 'center',
          padding: 32,
        }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            margin: '0 auto 12px',
            background: '#E2F6EA',
            color: '#0A6B37',
            display: 'grid',
            placeItems: 'center',
          }}>
          <Icon name="check" />
        </div>
        <h2 style={{ margin: 0, font: '800 22px/32px var(--font-arabic)' }}>{title}</h2>
        <p className="cap">
          {done.packageName} · لحد <DateLong date={parseDay(done.endsAt)} /> · فاتورة{' '}
          <span className="num">{done.invoice}</span>
        </p>
        <div className="note mt">
          {done.amount === 0 ? 'ببلاش · عرض الإطلاق، مفيش فلوس اتدفعت.' : 'دفع تجريبي · مفيش فلوس حقيقية اتحركت.'}
        </div>
        <div className="row mt" style={{ justifyContent: 'center', gap: 8 }}>
          <button type="button" className="wb p" onClick={() => go('products')}>
            <Icon name="box" />
            روح لمنتجاتي
          </button>
          <button type="button" className="wb g" onClick={() => go('sub')}>
            اشتراكي
          </button>
        </div>
      </div>
    );

  // Launch offer: a first subscription is free for the first merchants; an upgrade inside the free period stays free.
  const freeNew = mode === 'new' && !s && Boolean(offer?.open);
  const freeUpgrade = mode === 'upgrade' && !!s && !!offer?.myTrialEnds && s.endsAt <= offer.myTrialEnds;
  const free = freeNew || freeUpgrade;
  const base = mode === 'upgrade' ? prorate(dash, p) : p.price;
  const disc = promo?.ok && mode !== 'upgrade' ? Math.round((base * promo.pct) / 100) : 0;
  const total = free ? 0 : base - disc;

  const apply = async () => {
    const c = code.trim();
    if (!c) return setPromo(null);
    try {
      setPromo(await checkPromo(c));
    } catch (e) {
      setPromo({ ok: false, why: errorMessage(e) });
    }
  };

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await checkout(merchantId, p.id, mode, method, promo?.ok ? promo.code : null, freeNew);
      await refresh();
      setDone(r);
      toast(r.amount === 0 ? 'تم ببلاش · عرض الإطلاق' : 'الدفع التجريبي تم');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="g g3">
      <div className="wc span2">
        <h3>
          {mode === 'upgrade'
            ? 'ترقية الباقة'
            : mode === 'renew'
              ? 'تجديد الاشتراك'
              : freeNew
                ? 'تفعيل الاشتراك'
                : 'دفع الاشتراك'}
        </h3>
        {free && offer ? (
          <div className="note ok mt">
            {freeNew ? (
              <>
                <b>عرض الإطلاق:</b> إنت من أول {offer.total} تاجر، فأول {offer.months} شهور عليك ببلاش. بعد كده
                بيتجدد بـ <span className="num">{fmt(p.price)}</span> EGP كل {p.days} يوم.
              </>
            ) : (
              <>
                <b>عرض الإطلاق:</b> الترقية ببلاش طول فترة العرض. بعدها التجديد بسعر {p.name}.
              </>
            )}
          </div>
        ) : (
          <p className="cap">دفع تجريبي · مفيش بوابة دفع حقيقية</p>
        )}
        {free ? null : (
          <>
            <div className="fl mt">
              <label>طريقة الدفع</label>
              <div className="pmeth">
                {(Object.entries(PAY_METHODS) as [PayMethod, [string, string, string]][]).map(([k, [l, bg, t]]) => (
                  <button key={k} type="button" className={method === k ? 'on' : ''} onClick={() => setMethod(k)}>
                    <i style={{ background: bg }}>{t}</i>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {method === 'card' ? (
              <div className="fgrid">
                <div className="fl">
                  <label>رقم الكارت</label>
                  <input className="ltr" value="4242 4242 4242 4242" disabled />
                </div>
                <div className="fl">
                  <label>الانتهاء · CVV</label>
                  <input className="ltr" value="12/28 · •••" disabled />
                </div>
              </div>
            ) : method === 'fawry' ? (
              <div className="note">هيطلعلك كود فوري تدفع بيه من أي منفذ خلال 48 ساعة (تجريبي).</div>
            ) : (
              <div className="fl">
                <label>رقم المحفظة / عنوان الدفع</label>
                <input className="ltr" value={WALLET[method]} disabled />
              </div>
            )}
            {mode !== 'upgrade' ? (
              <div className="fl">
                <label htmlFor="mpromo">كود خصم</label>
                <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                  <input
                    id="mpromo"
                    className="ltr"
                    value={code}
                    placeholder="WHITEFRI"
                    style={{ flex: 1 }}
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <button type="button" className="wb s" onClick={apply}>
                    طبّق
                  </button>
                </div>
                {promo ? (
                  <div className={`h ${promo.ok ? '' : 'err'}`}>
                    {promo.ok ? `خصم ${promo.pct}% · ${promo.label}` : promo.why}
                  </div>
                ) : null}
              </div>
            ) : null}
          </>
        )}
        {error ? (
          <div className="note err" style={{ marginBottom: 10 }}>
            {error}
          </div>
        ) : null}
        <button
          type="button"
          className="wb p"
          style={{ width: '100%', height: 46, fontSize: 15 }}
          disabled={busy}
          onClick={pay}>
          {busy ? (
            <>
              <span className="spin2" />
              {free ? 'بيتفعّل…' : 'بيتم الدفع…'}
            </>
          ) : free ? (
            <>
              <Icon name="check" />
              {freeNew ? 'فعّل اشتراكي ببلاش' : 'رقّي ببلاش'}
            </>
          ) : (
            <>
              <Icon name="check" />
              ادفع {fmt(total)} EGP (تجريبي)
            </>
          )}
        </button>
        <button type="button" className="wb g mt" style={{ width: '100%' }} onClick={() => go('sub')}>
          رجوع
        </button>
      </div>
      <div className="wc">
        <h3>الملخص</h3>
        <div className="wpk mt" style={{ border: 0, padding: 0 }}>
          <div className="nm">
            {p.name} <small>{p.ar}</small>
          </div>
          <ul>
            {p.features.slice(0, 3).map((f) => (
              <li key={f}>
                <Icon name="check" />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <table className="sumtbl mt">
          <tbody>
            <tr>
              <td>
                {mode === 'upgrade' ? (
                  <>
                    فرق الأيام الباقية (<span className="num">{daysLeft(dash)}</span> يوم)
                  </>
                ) : (
                  <>
                    {freeNew && offer ? (
                      <>أول {offer.months} شهور</>
                    ) : (
                      <>
                        الباقة (<span className="num">{p.days}</span> يوم)
                      </>
                    )}
                  </>
                )}
              </td>
              <td>{free ? 'ببلاش' : fmt(base)}</td>
            </tr>
            {disc && promo?.ok ? (
              <tr>
                <td>خصم {promo.code}</td>
                <td>−{fmt(disc)}</td>
              </tr>
            ) : null}
            <tr className="t">
              <td>الإجمالي</td>
              <td>{fmt(total)} EGP</td>
            </tr>
          </tbody>
        </table>
        <p className="cap mt">
          {mode === 'upgrade'
            ? `الحد بيزيد فوراً لـ ${p.limit ?? '∞'} منتج. التجديد الجاي بسعر ${p.name}.`
            : mode === 'renew'
              ? `المدة الجديدة بتبدأ ${subState(dash) === 'expired' ? 'النهارده' : 'بعد ما الحالية تخلص'}.`
              : freeNew
                ? 'الاشتراك بيبدأ النهارده.'
                : 'الاشتراك بيبدأ أول ما الدفع يتم.'}
        </p>
      </div>
    </div>
  );
}

/** Prototype `pages.checkout` (M05 / M06 / M09 / M12). */
export function CheckoutPage() {
  const { ready, checkoutIntent, go } = useMerchant();
  useEffect(() => {
    if (ready && !checkoutIntent) go('sub');
  }, [ready, checkoutIntent, go]);
  if (!ready || !checkoutIntent) return null;
  return <Checkout key={checkoutIntent.key} intent={checkoutIntent} />;
}

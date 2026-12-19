'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { Egp, Kpi, Pill, Table, Toggle } from '@/components/ui';
import { SubPill } from '@/features/dashboard/common';
import {
  type Dash,
  type DashPackage,
  daysLeft,
  live,
  type SubAction,
  subscriptionAction,
  subState,
} from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { PAY_KIND } from '@/features/finance/FeesPage';
import { errorMessage } from '@/features/onboarding/api';
import { PAY_METHODS } from '@/features/onboarding/constants';
import { DateLong } from '@/features/onboarding/parts';
import { useLaunchOffer } from '@/features/onboarding/useLaunchOffer';
import { dShort, fmt, parseDay } from '@/lib/format';

const POLICY_LABEL = (d: Dash) =>
  ({
    keep: 'المنتجات تفضل ظاهرة',
    grace_then_hide: `سماح ${d.policy.grace} أيام وبعدين إخفاء`,
    hide_now: 'إخفاء فوري',
  })[d.policy.expiry];

function Invoice({ dash, invoice }: { dash: Dash; invoice: string }) {
  const p = dash.payments.find((x) => x.invoice === invoice)!;
  const m = dash.merchant;
  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}>
        <div>
          <b style={{ font: '800 18px/24px var(--font-arabic)' }}>بياعين للتجارة الإلكترونية</b>
          <div className="mut" style={{ fontSize: 12 }}>
            فاتورة اشتراك · تجريبية
          </div>
        </div>
        <Image src="/logo.png" alt="" width={44} height={44} style={{ width: 44, height: 44, borderRadius: 12 }} />
      </div>
      <dl className="kv mt">
        <dt>إلى</dt>
        <dd>{m.legal ?? m.store}</dd>
        <dt>السجل التجاري</dt>
        <dd className="num">{m.cr ?? '—'}</dd>
        <dt>التاريخ</dt>
        <dd>
          <DateLong date={parseDay(p.date)} />
        </dd>
        <dt>البند</dt>
        <dd>
          باقة {p.pkg} · {PAY_KIND[p.kind]}
        </dd>
        <dt>الطريقة</dt>
        <dd>{p.method === 'launch_offer' ? 'عرض الإطلاق (ببلاش)' : (PAY_METHODS[p.method]?.[0] ?? p.method)}</dd>
        <dt>المبلغ</dt>
        <dd>
          <Egp n={p.amount} />
        </dd>
        <dt>الحالة</dt>
        <dd>{p.status === 'paid' ? 'مدفوعة' : 'مستردة'}</dd>
      </dl>
      <div className="note mt">فاتورة تجريبية للنموذج. مش مستند ضريبي.</div>
    </>
  );
}

/** Prototype `pages.sub` (M04 / M11 / M17). */
export function SubscriptionPage() {
  const { ready, dash, own, merchantId, refresh, toast, modal, startCheckout, renewNow } = useMerchant();
  const [busy, setBusy] = useState(false);
  const offer = useLaunchOffer();
  if (!ready) return null;
  const m = dash.merchant;
  const s = dash.subscription;
  const state = subState(dash);
  const used = live(dash).length;
  const current = s && ['active', 'expiring'].includes(state);

  if ((m.status === 'pending' && !own) || m.status === 'suspended')
    return (
      <div className="wc">
        {m.status === 'pending' ? 'الاشتراك هيتفعّل بعد موافقة بياعين على طلب التسجيل.' : 'حسابك موقوف. تواصل مع الدعم.'}
      </div>
    );

  const act = async (a: SubAction, msg: string, pkg?: string) => {
    setBusy(true);
    try {
      await subscriptionAction(merchantId, a, pkg);
      await refresh();
      modal(null);
      toast(msg);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const downgrade = (np: DashPackage) =>
    modal({
      title: 'تخفيض الباقة',
      body: (
        <>
          <p style={{ font: '500 13.5px/22px var(--font-arabic)' }}>
            هتكمّل على <b>{s!.name}</b> لحد <DateLong date={parseDay(s!.endsAt)} />، وبعدين التجديد هيبقى على{' '}
            <b>{np.name}</b> بـ <b className="num">{fmt(np.price)}</b> EGP.
          </p>
          {np.limit != null ? (
            <div className="note warn">
              حد {np.name} هو {np.limit} منتج. عندك {used} منتج.
            </div>
          ) : null}
        </>
      ),
      foot: (
        <>
          <button type="button" className="wb p" onClick={() => act('schedule', 'التخفيض اتجدول للتجديد الجاي', np.id)}>
            أكّد التخفيض
          </button>
          <button type="button" className="wb g" onClick={() => modal(null)}>
            رجوع
          </button>
        </>
      ),
    });

  const card = (p: DashPackage) => {
    const cur = !!current && s!.packageId === p.id;
    const up = !!current && p.price > s!.price;
    const down = !!current && p.price < s!.price;
    const overLimit = p.limit != null && used > p.limit;
    return (
      <div key={p.id} className={`wpk ${cur ? 'wcur' : ''}`}>
        {p.id === 'm-business' ? <span className="wrib">الأكثر اختياراً</span> : null}
        <div className="nm">
          {p.name} <small>{p.ar}</small>
        </div>
        <div className="pr">
          {fmt(p.price)} <small>EGP / {p.days} يوم</small>
        </div>
        <div className="meta">
          <Pill text={p.limit == null ? 'منتجات بلا حد*' : `حتى ${p.limit} منتج`} color="blue" icon="box" />
        </div>
        <ul>
          {p.features.map((f) => (
            <li key={f}>
              <Icon name="check" />
              {f}
            </li>
          ))}
        </ul>
        <div className="acts">
          {cur ? (
            <Pill text="باقتك الحالية" color="violet" icon="check" />
          ) : up ? (
            <button type="button" className="wb p" onClick={() => startCheckout(p.id, 'upgrade')}>
              <Icon name="trend" />
              رقّي دلوقتي
            </button>
          ) : down ? (
            <>
              <button type="button" className="wb g" disabled={overLimit} onClick={() => downgrade(p)}>
                خفّض عند التجديد
              </button>
              {overLimit ? (
                <div className="mut" style={{ font: '500 11px/16px var(--font-arabic)' }}>
                  عندك {used} منتج · أكتر من حد الباقة
                </div>
              ) : null}
            </>
          ) : (
            <button type="button" className="wb p" onClick={() => startCheckout(p.id, 'new')}>
              <Icon name="crown" />
              {state === 'expired' ? 'اشترك' : 'اختار الباقة'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const scheduled = s?.scheduled ? dash.packages.find((p) => p.id === s.scheduled) : null;
  const left = daysLeft(dash);
  const reminders = dash.policy.reminders;

  return (
    <>
      <div className="phead">
        <div>
          <h2>اشتراكي</h2>
          <p>الباقات ربع سنوية وقابلة للتعديل من بياعين. الاشتراك شرط لنشر منتجات جديدة.</p>
        </div>
      </div>

      {s ? (
        <div className="g g3">
          <div className="wc span2">
            <div className="hd">
              <h3>
                {s.name} <SubPill dash={dash} />{' '}
                {s.legacy ? <Pill text="سعرك القديم محفوظ لحد التجديد" color="violet" /> : null}
              </h3>
              <span className="num mut">{s.code}</span>
            </div>
            <div className="g g4" style={{ gap: 10 }}>
              <Kpi
                k="بدأ"
                v={
                  <span style={{ fontSize: 15 }}>
                    <DateLong date={parseDay(s.startsAt)} />
                  </span>
                }
                icon="calendar"
              />
              <Kpi
                k="بينتهي"
                v={
                  <span style={{ fontSize: 15 }}>
                    <DateLong date={parseDay(s.endsAt)} />
                  </span>
                }
                icon="calendar"
                bg="#FFF1DC"
                fg="#8A4B00"
              />
              <Kpi
                k="الأيام الباقية"
                v={<span className="num">{Math.max(0, left)}</span>}
                d={state === 'expired' ? 'منتهي' : undefined}
                icon="clock"
                bg={state === 'expired' ? '#FDE7E5' : '#E2F6EA'}
                fg={state === 'expired' ? '#B3261E' : '#0A6B37'}
              />
              <Kpi
                k="المنتجات"
                v={<span className="num">{`${used}/${s.limit ?? '∞'}`}</span>}
                icon="box"
                bg="#E2F3FF"
                fg="#005A9E"
              />
            </div>
            {scheduled ? (
              <div className="note info mt">
                تخفيض مجدول لـ <b>{scheduled.name}</b> عند التجديد{' '}
                <span className="num">{dShort(parseDay(s.endsAt))}</span>.{' '}
                <button
                  type="button"
                  className="wb g sm"
                  disabled={busy}
                  onClick={() => act('cancel_schedule', 'اتلغى التخفيض المجدول')}>
                  إلغاء التخفيض
                </button>
              </div>
            ) : null}
            <div className="row mt" style={{ gap: 8 }}>
              <button type="button" className="wb o" onClick={renewNow}>
                <Icon name="refund" />
                {state === 'expired' ? 'جدّد الاشتراك' : 'جدّد دلوقتي (هيضاف بعد المدة الحالية)'}
              </button>
              <Toggle
                on={s.autoRenew}
                label="تجديد تلقائي"
                disabled={busy}
                onChange={() =>
                  act(
                    s.autoRenew ? 'auto_off' : 'auto_on',
                    s.autoRenew ? 'التجديد التلقائي اتقفل' : 'التجديد التلقائي اتفعّل',
                  )
                }
              />
            </div>
            <div className="note mt">
              تذكيرات التجديد: قبل الانتهاء بـ{' '}
              {reminders.map((r, k) => (
                <span key={r}>
                  {k ? ' و ' : ''}
                  <span className="num">{r}</span>
                </span>
              ))}{' '}
              أيام على الإيميل والموبايل.
            </div>
          </div>
          <div className="wc">
            <h3>اختبار الانتهاء</h3>
            <p className="cap">للمراجعة بس · بيغيّر تاريخ الاشتراك في النموذج</p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                marginTop: 10,
              }}>
              {(
                [
                  ['test_soon', 'wb g', 'clock', 'خلّيه يخلص بعد 5 أيام'],
                  ['test_grace', 'wb g', 'alert', 'انتهى من يومين (فترة سماح)'],
                  ['test_expired', 'wb no', 'x', 'انتهى بعد فترة السماح'],
                ] as const
              ).map(([a, cls, icon, label]) => (
                <button
                  key={a}
                  type="button"
                  className={cls}
                  disabled={busy}
                  onClick={() => act(a, 'اتغيّر تاريخ الاشتراك (محاكاة) · شوف البانر وصفحة المنتجات وتطبيق العملاء')}>
                  <Icon name={icon} />
                  {label}
                </button>
              ))}
            </div>
            <div className="note mt">السياسة الحالية: {POLICY_LABEL(dash)}. مفيش حاجة بتتمسح.</div>
          </div>
        </div>
      ) : null}

      {!s && offer?.open ? (
        <div className="note ok mt">
          <b>عرض الإطلاق: أول {offer.months} شهور ببلاش</b> لأول {offer.total} تاجر، على أي باقة تختارها. فاضل{' '}
          <b className="num">{offer.left}</b> مكان.
        </div>
      ) : null}

      <div className="sec-t">
        الباقات <small>{current ? 'الترقية فورية بفرق الأيام الباقية · التخفيض عند التجديد' : ''}</small>
      </div>
      <div className="g g3">{dash.packages.map(card)}</div>
      <p className="cap mt">
        * استخدام عادل لحد <span className="num">{fmt(dash.packages.find((p) => p.fair)?.fair ?? 1000)}</span> منتج.
      </p>

      {s ? (
        <div className="g g2 mt">
          <div className="wc">
            <h3>سجل الاشتراك</h3>
            <div className="mt">
              <Table
                rows={s.history.map((h, k) => ({ ...h, k }))}
                rowKey={(h) => String(h.k)}
                cols={[
                  {
                    t: 'التاريخ',
                    f: (h) => <span className="num">{dShort(parseDay(h.d))}</span>,
                  },
                  { t: 'الحدث', f: (h) => h.what },
                  { t: 'المبلغ', n: true, f: (h) => fmt(h.amount) },
                ]}
              />
            </div>
          </div>
          <div className="wc">
            <h3>الفواتير</h3>
            <div className="mt">
              <Table
                rows={dash.payments}
                rowKey={(p) => p.invoice}
                cols={[
                  {
                    t: 'الفاتورة',
                    f: (p) => <span className="num">{p.invoice}</span>,
                  },
                  {
                    t: 'التاريخ',
                    f: (p) => <span className="num">{dShort(parseDay(p.date))}</span>,
                  },
                  { t: 'المبلغ', n: true, f: (p) => fmt(p.amount) },
                  {
                    t: '',
                    f: (p) => (
                      <button
                        type="button"
                        className="wb g sm"
                        onClick={() =>
                          modal({
                            title: (
                              <>
                                فاتورة <span className="num">{p.invoice}</span>
                              </>
                            ),
                            body: <Invoice dash={dash} invoice={p.invoice} />,
                            foot: (
                              <button type="button" className="wb g" onClick={() => toast('التصدير محاكاة في النموذج')}>
                                <Icon name="doc" />
                                تحميل PDF (تجريبي)
                              </button>
                            ),
                          })
                        }>
                        <Icon name="doc" />
                        عرض
                      </button>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

'use client';

import { Egp, Kpi, Pill, Table } from '@/components/ui';
import { balance } from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { dShort, fmt, parseDay } from '@/lib/format';

export const PAY_KIND = {
  new: 'اشتراك',
  renewal: 'تجديد',
  upgrade: 'ترقية',
} as const;

const PAYOUT_METHOD = { ip: 'إنستاباي', wallet: 'محفظة موبايل', bank: 'حساب بنكي' } as const;

/**
 * Settlements from the ledger: what the merchant earns on delivered orders (price after their Bayya3een discount)
 * becomes ready after the return window, is bundled every Saturday and transferred by Bayya3een with a reference.
 */
export function FeesPage() {
  const { ready, dash, go } = useMerchant();
  if (!ready) return null;
  const bal = balance(dash);
  const p = dash.payout;
  const L = dash.settlements;

  return (
    <>
      <div className="phead">
        <div>
          <h2>التسويات والاشتراك</h2>
          <p>
            بياعين بتاخد الخصم اللي حددته على كل منتج بس. فلوس الطلب بتبقى جاهزة بعد ما مهلة المرتجعات (
            <span className="num">{p.windowDays}</span> يوم من التسليم) تخلص، والتسويات بتتجهّز كل سبت وبتتحوّل على
            حسابك. اشتراكك بيتدفع لوحده ومش بيتخصم من التسويات.
          </p>
        </div>
      </div>
      {p.held ? (
        <div className="note err" style={{ marginBottom: 12 }}>
          <b>تسوياتك متوقفة</b> لأن المستندات ناقصة والمهلة خلصت. فلوسك محفوظة، وهتتحوّل أول ما تكمّل المستندات.{' '}
          <button type="button" className="wb s" onClick={() => go('documents')}>
            مستنداتي
          </button>
        </div>
      ) : null}
      <div className="g g4">
        <Kpi
          hero
          k="جاهز للتسوية الجاية"
          v={<Egp n={bal.open} />}
          d="بتتجهّز كل سبت"
          icon="wallet"
          bg="rgba(255,255,255,.12)"
          fg="#fff"
        />
        <Kpi k="مستني التحويل" v={<Egp n={bal.due} />} d="تسويات اتجهّزت" icon="clock" bg="#FFF1DC" fg="#8A4B00" />
        <Kpi
          k="في مهلة المرتجعات"
          v={<Egp n={bal.waiting} />}
          d={
            <>
              + <span className="num">{fmt(bal.pend)}</span> لطلبات لسه ماتسلّمتش
            </>
          }
          icon="truck"
          bg="#E0F4FA"
          fg="#0A6F8F"
        />
        <Kpi k="اتحوّل لك" v={<Egp n={p.paid} />} icon="check" bg="#E2F6EA" fg="#0A6B37" />
      </div>
      <p className="cap mt">
        {p.method && p.account ? (
          <>
            التسويات بتتحوّل على {PAYOUT_METHOD[p.method]}{' '}
            <bdi className="num" dir="ltr">
              {p.account}
            </bdi>
            . لو عايز تغيّره كلّم الدعم.
          </>
        ) : (
          'لسه مفيش حساب استلام للتسويات. كلّم الدعم يضيفه عشان تقدر تستلم فلوسك.'
        )}
      </p>

      <h3
        style={{
          font: '700 15px/22px var(--font-arabic)',
          margin: '20px 0 8px',
        }}>
        سجل التسويات
      </h3>
      <Table
        rows={L}
        rowKey={(s) => s.code}
        empty="لسه مفيش تسويات"
        cols={[
          {
            t: 'التسوية',
            f: (s) => (
              <>
                <span className="num">{s.code}</span>
                {s.legacy ? <div className="mut" style={{ fontSize: 11 }}>بيانات تجريبية</div> : null}
              </>
            ),
          },
          {
            t: 'الفترة',
            f: (s) => (
              <>
                {s.period}
                {s.settledAt ? (
                  <>
                    {' · '}
                    <span className="num">{dShort(parseDay(s.settledAt))}</span>
                  </>
                ) : null}
              </>
            ),
          },
          { t: 'مبيعات العملاء', n: true, f: (s) => fmt(s.gross) },
          { t: 'خصم بياعين', n: true, f: (s) => '−' + fmt(s.fee) },
          {
            t: 'مرتجعات',
            n: true,
            f: (s) => (s.refund ? '−' + fmt(s.refund) : '0'),
          },
          { t: 'الصافي', n: true, f: (s) => <b>{fmt(s.net)}</b> },
          {
            t: 'رقم التحويل',
            f: (s) =>
              s.reference ? (
                <span className="num" dir="ltr">
                  {s.reference}
                </span>
              ) : (
                '—'
              ),
          },
          {
            t: 'الحالة',
            f: (s) =>
              s.status === 'paid' ? (
                <Pill text="اتحوّل" color="green" icon="check" />
              ) : (
                <Pill text="مستني التحويل" color="amber" icon="clock" />
              ),
          },
        ]}
      />

      <h3
        style={{
          font: '700 15px/22px var(--font-arabic)',
          margin: '20px 0 8px',
        }}>
        مدفوعات الاشتراك
      </h3>
      <Table
        rows={dash.payments}
        rowKey={(p) => p.invoice}
        empty="مفيش مدفوعات"
        cols={[
          { t: 'الفاتورة', f: (p) => <span className="num">{p.invoice}</span> },
          { t: 'الباقة', f: (p) => p.pkg },
          { t: 'العملية', f: (p) => PAY_KIND[p.kind] },
          {
            t: 'التاريخ',
            f: (p) => <span className="num">{dShort(parseDay(p.date))}</span>,
          },
          { t: 'المبلغ', n: true, f: (p) => fmt(p.amount) },
          {
            t: 'الحالة',
            f: (p) =>
              p.status === 'paid' ? <Pill text="مدفوع" color="green" /> : <Pill text="مسترد" color="violet" />,
          },
        ]}
      />
    </>
  );
}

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

/** Prototype `pages.fees` (M14): marketplace fees per sale, weekly settlements, subscription payments. */
export function FeesPage() {
  const { ready, dash } = useMerchant();
  if (!ready) return null;
  const bal = balance(dash);
  const L = dash.settlements;
  const paid = L.filter((s) => s.status === 'paid').reduce((a, s) => a + s.net, 0);

  return (
    <>
      <div className="phead">
        <div>
          <h2>الرسوم والتسويات</h2>
          <p>رسوم السوق بتتخصم من كل بيعة. اشتراكك بيتدفع لوحده ومش بيتخصم من التسويات.</p>
        </div>
      </div>
      <div className="g g4">
        <Kpi
          hero
          k="مستحق في التسوية الجاية"
          v={<Egp n={bal.due + bal.open} />}
          d="كل يوم أحد"
          icon="wallet"
          bg="rgba(255,255,255,.12)"
          fg="#fff"
        />
        <Kpi k="طلبات لسه ماتسلّمتش" v={<Egp n={bal.pend} />} icon="truck" bg="#FFF1DC" fg="#8A4B00" />
        <Kpi
          k="رسوم السوق"
          v={<span className="num">{dash.merchant.fee}%</span>}
          d="اتفاقيتك مع بياعين"
          icon="percent"
          bg="#E0F4FA"
          fg="#0A6F8F"
        />
        <Kpi k="فلوس اتحوّلت لك" v={<Egp n={paid} />} d="آخر 5 أسابيع" icon="check" bg="#E2F6EA" fg="#0A6B37" />
      </div>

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
          { t: 'التسوية', f: (s) => <span className="num">{s.code}</span> },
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
          { t: 'المبيعات', n: true, f: (s) => fmt(s.gross) },
          { t: 'رسوم السوق', n: true, f: (s) => '−' + fmt(s.fee) },
          {
            t: 'مرتجعات',
            n: true,
            f: (s) => (s.refund ? '−' + fmt(s.refund) : '0'),
          },
          { t: 'الصافي', n: true, f: (s) => <b>{fmt(s.net)}</b> },
          {
            t: 'الحالة',
            f: (s) =>
              s.status === 'paid' ? (
                <Pill text="اتحوّل" color="green" icon="check" />
              ) : (
                <Pill text="مستحق" color="amber" icon="clock" />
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

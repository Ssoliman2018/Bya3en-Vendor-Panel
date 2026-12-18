'use client';

import { Icon } from '@/components/Icon';
import { Bars, Egp, HBars, Kpi } from '@/components/ui';
import { lineNet, salesItems, todayOf } from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { fmt } from '@/lib/format';

/** Prototype `pages.reports` (M15): last 21 days, this merchant's products only. */
export function ReportsPage() {
  const { ready, dash, toast } = useMerchant();
  if (!ready) return null;
  const items = salesItems(dash);
  const today = todayOf(dash);
  const days = Array.from({ length: 21 }, (_, k) => {
    const d = new Date(today);
    d.setDate(d.getDate() - 20 + k);
    return d;
  });
  const series = days.map((dd) => ({
    label: `${dd.getDate()}/${dd.getMonth() + 1}`,
    v: items
      .filter((i) => new Date(i.date).toDateString() === dd.toDateString())
      .reduce((a, i) => a + i.price * i.qty, 0),
  }));
  const byProduct = new Map<string, number>();
  for (const i of items) byProduct.set(i.name, (byProduct.get(i.name) ?? 0) + i.price * i.qty);
  const top = [...byProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const tot = series.reduce((a, x) => a + x.v, 0);
  // Bayya3een's share is the discount the merchant set on each product: customer price − seller price.
  const net = items.reduce((a, i) => a + lineNet(dash, i), 0);
  const kept = items.reduce((a, i) => a + i.price * Math.max(0, i.qty - i.returnedQty), 0) - net;

  return (
    <>
      <div className="phead">
        <div>
          <h2>تقارير المبيعات</h2>
          <p>آخر 21 يوم · مبيعات منتجاتك بس</p>
        </div>
        <button type="button" className="wb g" onClick={() => toast('التصدير محاكاة في النموذج')}>
          <Icon name="doc" />
          تصدير
        </button>
      </div>
      <div className="g g3">
        <Kpi k="المبيعات" v={<Egp n={tot} />} icon="cart" />
        <Kpi
          k="خصم بياعين"
          v={<Egp n={kept} />}
          d="الخصم اللي حددته على كل منتج"
          icon="percent"
          bg="#E0F4FA"
          fg="#0A6F8F"
        />
        <Kpi k="صافي ليك" v={<Egp n={net} />} icon="wallet" bg="#E2F6EA" fg="#0A6B37" />
      </div>
      <div className="wc mt">
        <h3>
          المبيعات اليومية <span className="sub">EGP</span>
        </h3>
        <div className="wchart mt">
          <Bars data={series} color="#7A00FF" h={170} />
        </div>
      </div>
      <div className="wc mt">
        <h3>أكتر منتجاتك مبيعاً</h3>
        <div className="mt">
          {top.length ? (
            <HBars
              rows={top.map(([name, v]) => ({
                l: name.slice(0, 26),
                v,
                f: fmt(v),
              }))}
              color="#7A00FF"
            />
          ) : (
            <div className="empty-w">لسه مفيش مبيعات في آخر 21 يوم</div>
          )}
        </div>
      </div>
    </>
  );
}

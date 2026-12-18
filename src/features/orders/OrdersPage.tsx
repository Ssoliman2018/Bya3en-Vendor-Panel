'use client';

import { useState } from 'react';

import { Table, Tabs } from '@/components/ui';
import { ItemPill } from '@/features/dashboard/common';
import { type DashItem, ISSUES, ITEM_ST, lineNet, NEXT_STEP, OPEN, setItemStatus } from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { errorMessage } from '@/features/onboarding/api';
import { dShort, fmt } from '@/lib/format';

type Tab = 'open' | 'done' | 'issues' | 'all';

const IN_TAB: Record<Tab, (i: DashItem) => boolean> = {
  open: (i) => OPEN.includes(i.status),
  done: (i) => i.status === 'delivered',
  issues: (i) => ISSUES.includes(i.status),
  all: () => true,
};

/** Prototype `pages.orders` (M13): only this merchant's items; in a shared order each seller ships its part. */
export function OrdersPage() {
  const { ready, dash, merchantId, refresh, toast } = useMerchant();
  const [tab, setTab] = useState<Tab>('open');
  const [busy, setBusy] = useState<string | null>(null);
  if (!ready) return null;
  const all = dash.items;
  const count = (t: Tab) => all.filter(IN_TAB[t]).length;
  const active = dash.merchant.status === 'active';

  const advance = async (i: DashItem) => {
    const nx = NEXT_STEP[i.status];
    if (!nx) return;
    setBusy(i.id);
    try {
      await setItemStatus(merchantId, i.id, nx[0]);
      await refresh();
      toast(`اتحدّثت حالة منتجك في ${i.order}: ${ITEM_ST[nx[0]]}`);
    } catch (e) {
      toast(errorMessage(e));
      await refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="phead">
        <div>
          <h2>الطلبات</h2>
          <p>
            الطلبات اللي اتدفعت وفيها منتجاتك. جهّز المنتج واضغط «جهّزته»، وبياعين بتبعت المندوب يستلمه وتطلع
            البوليصة. في الطلب المشترك كل تاجر بيجهّز الجزء بتاعه.
          </p>
        </div>
      </div>
      <Tabs
        cur={tab}
        onChange={setTab}
        items={[
          ['open', 'مفتوحة', count('open'), true],
          ['done', 'اتسلّمت', count('done')],
          ['issues', 'ملغية ومرتجعة', count('issues')],
          ['all', 'الكل', all.length],
        ]}
      />
      <Table
        rows={all.filter(IN_TAB[tab])}
        rowKey={(i) => i.id}
        empty="مفيش طلبات هنا"
        cols={[
          {
            t: 'الطلب',
            f: (i) => (
              <>
                <b className="num">{i.order}</b>
                {i.others ? (
                  <div className="mut" style={{ fontSize: 11 }}>
                    طلب مشترك مع {i.others} {i.others > 1 ? 'تجار' : 'تاجر'} تاني
                  </div>
                ) : null}
              </>
            ),
          },
          {
            t: 'التاريخ',
            f: (i) => <span className="num">{dShort(new Date(i.date))}</span>,
          },
          {
            t: 'المنتج',
            f: (i) => (
              <span
                style={{
                  display: 'inline-block',
                  maxWidth: 220,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  verticalAlign: 'bottom',
                }}>
                {i.name}
                {i.options ? <div className="mut" style={{ fontSize: 11 }}>{i.options}</div> : null}
              </span>
            ),
          },
          { t: 'الكمية', n: true, f: (i) => i.qty },
          {
            t: 'هتاخد',
            n: true,
            f: (i) => (
              <>
                {fmt(lineNet(dash, i))}
                {i.returnedQty ? (
                  <div className="mut" style={{ fontSize: 11 }}>
                    رجع <span className="num">{i.returnedQty}</span> من <span className="num">{i.qty}</span>
                  </div>
                ) : null}
              </>
            ),
          },
          { t: 'الشحن لـ', f: (i) => `${i.customer} · ${i.gov}` },
          {
            t: 'الحالة',
            f: (i) => (
              <>
                <ItemPill s={i.status} />
                {i.tracking && ['shipped', 'delivered'].includes(i.status) ? (
                  <div className="mut" style={{ fontSize: 11 }}>
                    {i.courier} · <span className="num">{i.tracking}</span>
                  </div>
                ) : null}
              </>
            ),
          },
          {
            t: '',
            f: (i) => {
              const nx = NEXT_STEP[i.status];
              return nx && active ? (
                <button type="button" className="wb p sm" disabled={busy === i.id} onClick={() => advance(i)}>
                  {nx[1]}
                </button>
              ) : null;
            },
          },
        ]}
      />
      <p className="cap mt">
        «هتاخد» = سعر البيع بعد خصم بياعين اللي حددته × القطع اللي ما رجعتش. الشحن والتسليم بيتسجلوا من فريق بياعين.
        بيانات العميل للشحن بس وممنوع استخدامها لأي غرض تاني.
      </p>
    </>
  );
}

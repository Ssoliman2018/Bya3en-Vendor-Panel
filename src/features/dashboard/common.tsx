'use client';

import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { Pill } from '@/components/ui';
import {
  canPublish,
  type Dash,
  type DashItem,
  ITEM_COLOR,
  ITEM_ST,
  nextPackage,
  prorate,
  SUB_LABEL,
  subState,
  usedSlots,
} from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { errorMessage, submitProduct } from '@/features/onboarding/api';
import { draftChecks, EMPTY_DRAFT, type ProductDraft } from '@/features/products/draft';
import { ProductFields } from '@/features/products/ProductFields';
import { fmt } from '@/lib/format';

export const ItemPill = ({ s }: { s: DashItem['status'] }) => <Pill text={ITEM_ST[s]} color={ITEM_COLOR[s]} />;

export function SubPill({ dash }: { dash: Dash }) {
  const [t, c, i] = SUB_LABEL[subState(dash)];
  return <Pill text={t} color={c} icon={i} />;
}

/** Prototype `upgradeHint()`: shown at ≥80% of the package limit. */
export function UpgradeHint() {
  const { dash, go, startCheckout } = useMerchant();
  const s = dash.subscription;
  if (!s || !['active', 'expiring'].includes(subState(dash)) || s.limit == null) return null;
  const used = usedSlots(dash);
  const lim = s.limit;
  const r = used / lim;
  if (r < 0.8) return null;
  const nxt = nextPackage(dash);
  if (!nxt) return null;
  const full = r >= 1;
  return (
    <div className={`uphint ${full ? 'full' : ''}`}>
      <span className="ui">
        <Icon name={full ? 'alert' : 'trend'} />
      </span>
      <div className="ut">
        <b>
          {full ? (
            <>
              وصلت لحد باقتك (<span className="num">{`${used}/${lim}`}</span>)
            </>
          ) : (
            <>
              قربت توصل لحد باقتك · فاضل <span className="num">{lim - used}</span> منتج
            </>
          )}
        </b>
        <div className={`usage ${full ? 'full' : 'warn'}`}>
          <i style={{ width: `${Math.min(100, r * 100)}%` }} />
        </div>
        <p>
          باقة <b>{nxt.name}</b> بتسمح بـ{' '}
          {nxt.limit == null ? (
            'منتجات بلا حد (استخدام عادل)'
          ) : (
            <>
              <span className="num">{nxt.limit}</span> منتج
            </>
          )}
          . الترقية فورية وبتدفع فرق الأيام الباقية بس (≈ <b className="num">{fmt(prorate(dash, nxt))}</b> EGP). رسوم
          السوق ونسبة عمولة البيّاعين مابتتغيّرش.
        </p>
      </div>
      <div className="ua">
        <button type="button" className="wb p" onClick={() => startCheckout(nxt.id, 'upgrade')}>
          <Icon name="crown" />
          رقّي لـ {nxt.name}
        </button>
        <button type="button" className="wb g sm" onClick={() => go('sub')}>
          قارن الباقات
        </button>
      </div>
    </div>
  );
}

/** Prototype `addp` modal (M07). */
function AddProductModal({ used, lim }: { used: number; lim: number | null }) {
  const { dash, merchantId, modal, refresh, go, toast } = useMerchant();
  const first = dash.products.find((p) => p.status !== 'rejected')?.category ?? dash.merchant.category ?? 'kitchen';
  const [cat, setCat] = useState(first);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const category = dash.categories.find((c) => c.id === cat);
  const limits = category ? { min: category.minDiscount, max: category.maxDiscount } : null;
  const missing = draftChecks(draft, limits).find(([ok]) => !ok);

  const send = async () => {
    if (missing) {
      setError(`ناقص: ${missing[1]}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitProduct(merchantId, draft, null, cat);
      await refresh();
      modal(null);
      go('products');
      toast('المنتج اتبعت للمراجعة · هيظهر للإدارة في «مراجعة منتجات التجار»');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mb">
        <ProductFields
          value={draft}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
          merchantId={merchantId}
          limits={limits}
          idPrefix="mp"
          category={
            <div className="fl">
              <label htmlFor="mp_c">القسم</label>
              <select id="mp_c" value={cat} onChange={(e) => setCat(e.target.value)}>
                {dash.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          }
        />
        <div className="note">
          المنتج هيتبعت للمراجعة وبيتحسب من حد باقتك (<span className="num">{`${used + 1}/${lim ?? '∞'}`}</span>).
        </div>
        {error ? <div className="note err mt">{error}</div> : null}
      </div>
      <div className="mf">
        <button type="button" className="wb p" disabled={busy} onClick={send}>
          {busy ? <span className="spin2" /> : <Icon name="check" />}
          ابعت للمراجعة
        </button>
        <button type="button" className="wb g" onClick={() => modal(null)}>
          إلغاء
        </button>
      </div>
    </>
  );
}

/** Prototype `acts.addp`: guided first product, the add modal, or why it's blocked (M03). */
export function useAddProduct() {
  const { dash, own, state, go, modal } = useMerchant();
  return () => {
    if (own && !state.submission) {
      go('first');
      return;
    }
    const cp = canPublish(dash, own);
    if (!cp.ok) {
      modal({
        title: 'مش هتقدر تضيف منتج دلوقتي',
        body: <div className={`note ${cp.limit ? 'warn' : 'err'}`}>{cp.why}</div>,
        foot: (
          <>
            <button type="button" className={`wb ${cp.limit ? 'p' : 'o'}`} onClick={() => go('sub')}>
              <Icon name="crown" />
              {cp.limit ? 'رقّي باقتك' : 'اشترك أو جدّد'}
            </button>
            <button type="button" className="wb g" onClick={() => modal(null)}>
              رجوع
            </button>
          </>
        ),
      });
      return;
    }
    modal({
      title: 'منتج جديد',
      raw: true,
      body: <AddProductModal used={cp.used} lim={cp.lim} />,
    });
  };
}
